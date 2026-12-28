import { ethers } from 'ethers';

export const AUDIT_EIP712_TYPES = {
  AuditAttestation: [
    { name: 'auditId', type: 'uint256' },
    { name: 'kategori', type: 'string' },
    { name: 'namaAktivitas', type: 'string' },
    { name: 'sistemAset', type: 'string' },
    { name: 'tingkatRisiko', type: 'string' },
    { name: 'deskripsi', type: 'string' },
    { name: 'catatanTambahan', type: 'string' },
    { name: 'pencatatEmail', type: 'string' },
    { name: 'dataHash', type: 'bytes32' },
  ],
};

export function buildAuditTypedData(auditData, chainId) {
  const numericChainId = Number(chainId) || 1337;
  const domain = {
    name: 'TrustAudit',
    version: '1',
    chainId: numericChainId,
  };

  const message = {
    auditId: Number(auditData.auditId),
    kategori: String(auditData.kategori || '').trim(),
    namaAktivitas: String(auditData.namaAktivitas || '').trim(),
    sistemAset: String(auditData.sistemAset || '').trim(),
    tingkatRisiko: String(auditData.tingkatRisiko || '').trim().toLowerCase(),
    deskripsi: String(auditData.deskripsi || '').trim(),
    catatanTambahan: String(auditData.catatanTambahan || '').trim(),
    pencatatEmail: String(
      auditData.pencatat?.email || auditData.pencatatEmail || ''
    ).trim(),
    dataHash: String(auditData.dataHash || '').trim(),
  };

  return { domain, types: AUDIT_EIP712_TYPES, message };
}

export function verifyAuditSignature(auditData, signatureProof) {
  if (!signatureProof || !signatureProof.signed || !signatureProof.signature) {
    return {
      status: 'unsigned',
      recoveredAddress: null,
      expectedAddress: null,
      matchesSigner: false,
      matchesRecorder: null,
      reason: 'Rekaman ini belum memiliki tanda tangan kriptografis EIP-712 dari pelapor.',
    };
  }

  try {
    const { domain, types, message } = buildAuditTypedData(auditData, signatureProof.chainId);
    const recoveredAddress = ethers.verifyTypedData(
      domain,
      types,
      message,
      signatureProof.signature
    );
    const expectedAddress = ethers.getAddress(signatureProof.signerAddress);
    const matchesSigner = recoveredAddress.toLowerCase() === expectedAddress.toLowerCase();

    const recorderWallet = auditData?.blockchain?.recorderWallet;
    const matchesRecorder =
      recorderWallet && ethers.isAddress(recorderWallet)
        ? recoveredAddress.toLowerCase() === recorderWallet.toLowerCase()
        : null;

    return {
      status: matchesSigner ? 'valid' : 'invalid',
      recoveredAddress,
      expectedAddress,
      matchesSigner,
      matchesRecorder,
      reason: matchesSigner
        ? 'Tanda tangan EIP-712 terverifikasi. Alamat wallet pelapor terbukti secara matematis menandatangani isi catatan ini.'
        : 'Tanda tangan EIP-712 tidak cocok dengan data basis data saat ini. Isi catatan telah berubah setelah ditandatangani.',
    };
  } catch (err) {
    return {
      status: 'invalid',
      recoveredAddress: null,
      expectedAddress: signatureProof.signerAddress || null,
      matchesSigner: false,
      matchesRecorder: null,
      reason: 'Gagal memverifikasi tanda tangan EIP-712: ' + (err?.message || 'Format bukti tidak valid'),
    };
  }
}
