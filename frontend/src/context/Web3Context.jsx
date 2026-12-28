import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import contractABI from '../contracts/ITAuditTrailABI.json';
import { buildAuditTypedData } from '../utils/eip712';

const Web3Context = createContext(null);

// Alamat contract default (dapat diubah melalui UI atau file deployment)
const DEFAULT_CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState('');
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [walletError, setWalletError] = useState('');
  const [contractAddress, setContractAddress] = useState(
    localStorage.getItem('trustaudit_contract') || DEFAULT_CONTRACT_ADDRESS
  );

  // Periksa apakah MetaMask sudah terpasang
  const isMetaMaskAvailable = typeof window !== 'undefined' && Boolean(window.ethereum);

  useEffect(() => {
    if (isMetaMaskAvailable) {
      // Cek apakah sudah terhubung sebelumnya
      window.ethereum
        .request({ method: 'eth_accounts' })
        .then((accounts) => {
          if (accounts.length > 0) {
            setAccount(accounts[0]);
          }
        })
        .catch(console.error);

      window.ethereum
        .request({ method: 'eth_chainId' })
        .then((id) => setChainId(parseInt(id, 16)))
        .catch(console.error);

      // Event listener perubahan akun / network
      const handleAccountsChanged = (accounts) => {
        setAccount(accounts.length > 0 ? accounts[0] : '');
      };
      const handleChainChanged = (id) => {
        setChainId(parseInt(id, 16));
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, [isMetaMaskAvailable]);

  // Hubungkan ke MetaMask
  const connectWallet = async () => {
    setWalletError('');
    if (!isMetaMaskAvailable) {
      setWalletError('MetaMask tidak terdeteksi. Instal ekstensi MetaMask pada browser Anda untuk menandatangani transaksi on-chain.');
      return false;
    }
    setIsConnecting(true);
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      setAccount(accounts[0]);
      return true;
    } catch (err) {
      console.error('Error connecting wallet:', err);
      setWalletError('Gagal menghubungkan MetaMask: ' + (err.message || err));
      return false;
    } finally {
      setIsConnecting(false);
    }
  };

  // Ambil instance Smart Contract
  const getContractInstance = async (withSigner = false) => {
    if (!isMetaMaskAvailable) throw new Error('MetaMask tidak tersedia');

    const provider = new ethers.BrowserProvider(window.ethereum);
    if (withSigner) {
      const signer = await provider.getSigner();
      return new ethers.Contract(contractAddress, contractABI, signer);
    }
    return new ethers.Contract(contractAddress, contractABI, provider);
  };

  // Catat Audit ke Blockchain (Transaksi Write - Butuh Gas)
  const recordAuditOnChain = async (auditId, dataHash) => {
    try {
      if (!account) {
        const connected = await connectWallet();
        if (!connected) throw new Error('Silakan hubungkan wallet MetaMask terlebih dahulu');
      }

      if (!ethers.isAddress(contractAddress)) {
        throw new Error('Alamat Smart Contract tidak valid');
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const signerAddress = await signer.getAddress();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);

      console.log(`Mengirim transaksi ke smart contract: auditId=${auditId}, dataHash=${dataHash}`);

      const tx = await contract.recordAudit(auditId, dataHash);
      console.log('Transaksi terkirim, menunggu konfirmasi blok...', tx.hash);

      const receipt = await tx.wait();
      console.log('Transaksi terkonfirmasi di blok:', receipt.blockNumber);

      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        recorder: signerAddress,
      };
    } catch (err) {
      console.error('Error recordAuditOnChain:', err);
      throw err;
    }
  };

  // Verifikasi Audit langsung dari Blockchain (Read-only / View - Gratis Gas)
  const verifyAuditOnChain = async (auditId, dataHash) => {
    try {
      if (!isMetaMaskAvailable) {
        return {
          success: false,
          error: 'MetaMask tidak terdeteksi di browser',
        };
      }

      if (!ethers.isAddress(contractAddress)) {
        return {
          success: false,
          error: 'Alamat Smart Contract tidak valid',
        };
      }

      const contract = await getContractInstance(false);
      const [isValid, onChainHash, timestamp, recorder] = await contract.verifyAudit(
        auditId,
        dataHash
      );

      return {
        success: true,
        isValid,
        onChainHash,
        timestamp: Number(timestamp),
        recorder,
      };
    } catch (err) {
      return {
        success: false,
        error: err?.shortMessage || err?.reason || err?.message || 'Kontrak tidak terjangkau pada jaringan aktif',
      };
    }
  };

  // Tanda Tangan Kriptografis EIP-712 Pelapor (Off-Chain, Gratis Gas, Non-Repudiation)
  const signAuditTypedData = async (auditData) => {
    if (!isMetaMaskAvailable) {
      throw new Error('MetaMask tidak terdeteksi di browser Anda.');
    }

    if (!account) {
      const connected = await connectWallet();
      if (!connected) {
        throw new Error('Hubungkan wallet MetaMask terlebih dahulu untuk menandatangani catatan.');
      }
    }

    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    const activeChainId = Number(network.chainId);
    const signer = await provider.getSigner();
    const signerAddress = await signer.getAddress();

    const { domain, types, message } = buildAuditTypedData(auditData, activeChainId);
    const signature = await signer.signTypedData(domain, types, message);

    return {
      success: true,
      signature,
      signerAddress,
      chainId: activeChainId,
    };
  };

  return (
    <Web3Context.Provider
      value={{
        account,
        chainId,
        isConnecting,
        isMetaMaskAvailable,
        contractAddress,
        setContractAddress: (addr) => {
          setContractAddress(addr);
          localStorage.setItem('trustaudit_contract', addr);
        },
        connectWallet,
        walletError,
        clearWalletError: () => setWalletError(''),
        recordAuditOnChain,
        verifyAuditOnChain,
        signAuditTypedData,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
};

export const useWeb3 = () => useContext(Web3Context);
