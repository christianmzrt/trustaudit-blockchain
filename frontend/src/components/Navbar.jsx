import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, NavLink, useLocation } from 'react-router-dom';
import { ethers } from 'ethers';
import { useAuth } from '../context/AuthContext';
import { useWeb3 } from '../context/Web3Context';
import {
  Wallet,
  LogOut,
  Settings,
  Menu,
  X,
  FileClock,
  ShieldCheck,
  LayoutDashboard,
  FilePlus2,
  FileSpreadsheet,
  UserCircle2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export function VaultMark({ size = 34 }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex items-center justify-center rounded-lg bg-white overflow-hidden shrink-0 border border-[#DCE4E8]"
    >
      <img
        src="/logo-trustaudit.jpg"
        alt="Logo TrustAudit"
        width={size}
        height={size}
        className="w-full h-full object-cover scale-[1.32]"
      />
    </span>
  );
}

export default function Navbar({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    account,
    chainId,
    connectWallet,
    isConnecting,
    walletError,
    clearWalletError,
    contractAddress,
    setContractAddress,
  } = useWeb3();

  const [showConfig, setShowConfig] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [inputAddress, setInputAddress] = useState(contractAddress);
  const [configFeedback, setConfigFeedback] = useState(null);

  const configBtnRef = useRef(null);
  const configInputRef = useRef(null);
  const menuBtnRef = useRef(null);
  const drawerCloseRef = useRef(null);
  const mainScrollRef = useRef(null);

  useEffect(() => {
    setInputAddress(contractAddress);
  }, [contractAddress]);

  useEffect(() => {
    setMobileOpen(false);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => {
      if (e.matches) setMobileOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!mobileOpen && !showConfig) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (mobileOpen) {
      setTimeout(() => drawerCloseRef.current?.focus(), 0);
    } else if (showConfig) {
      setTimeout(() => configInputRef.current?.focus(), 0);
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (mobileOpen) {
          setMobileOpen(false);
          menuBtnRef.current?.focus();
        } else if (showConfig) {
          setShowConfig(false);
          configBtnRef.current?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, showConfig]);

  const navItems = [
    { to: '/', label: 'Dasbor', icon: LayoutDashboard, end: true },
    { to: '/audits', label: 'Audit Log', icon: FileClock },
    ...(user?.role !== 'auditor'
      ? [{ to: '/create', label: 'Catat Baru', icon: FilePlus2 }]
      : []),
    ...(user?.role !== 'staf_it'
      ? [
          { to: '/verify', label: 'Verifikasi', icon: ShieldCheck },
          { to: '/reports', label: 'Laporan', icon: FileSpreadsheet },
        ]
      : []),
  ];

  const getNetworkLabel = (id) => {
    if (id === 1337 || id === 31337) return 'Hardhat Lokal';
    if (id === 11155111) return 'Sepolia';
    if (id === 1) return 'Mainnet';
    return id ? `Chain ${id}` : '';
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin':
        return { label: 'Admin', cls: 'ta-badge-lilac' };
      case 'auditor':
        return { label: 'Auditor', cls: 'ta-badge-green' };
      default:
        return { label: 'Staf IT', cls: 'ta-badge-neutral' };
    }
  };

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const closeConfigModal = () => {
    setShowConfig(false);
    configBtnRef.current?.focus();
  };

  const handleSaveContract = (e) => {
    e.preventDefault();
    const trimmed = inputAddress.trim();
    if (!ethers.isAddress(trimmed)) {
      setConfigFeedback({
        type: 'error',
        text: 'Format alamat Smart Contract tidak valid. Harus diawali 0x dengan panjang 42 karakter.',
      });
      return;
    }
    setContractAddress(trimmed);
    setConfigFeedback({
      type: 'success',
      text: 'Alamat Smart Contract berhasil diperbarui dan disimpan di browser.',
    });
  };

  const roleMeta = getRoleLabel(user?.role);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-white print:h-auto print:overflow-visible">
      <div className="flex-1 flex min-w-0 min-h-0">
        {/* Single Fixed-Width Deep-Teal Sidebar (Desktop) */}
        <aside
          aria-label="Navigasi utama"
          className="hidden lg:flex flex-col justify-between w-[220px] shrink-0 ta-rail h-full z-30 print:hidden"
        >
          <div className="flex flex-col min-h-0 flex-1">
            {/* Brand Header - exact 64px (h-16) matching topbar border-to-border */}
            <Link
              to="/"
              aria-label="TrustAudit, kembali ke dasbor"
              className="h-16 px-4 gap-2.5 flex items-center border-b border-white/10 shrink-0 box-border"
            >
              <VaultMark size={32} />
              <span className="font-head font-semibold text-lg tracking-[-0.02em] text-white truncate">
                TrustAudit
              </span>
            </Link>

            {/* Primary Navigation Links */}
            <nav className="p-2.5 space-y-1 flex-1 overflow-y-auto">
              <p className="px-3 pt-2 pb-1 text-[11px] font-medium text-[#A9C7CA] tracking-wide">
                Menu Utama
              </p>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 min-h-[44px] text-[13px] rounded-xl transition-colors ${
                        isActive ? 'ta-rail-item-active' : 'ta-rail-item'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Bottom Settings Action (Single Location for Admin Smart Contract) */}
          {user?.role === 'admin' && (
            <div className="p-2.5 border-t border-white/10 shrink-0">
              <button
                ref={configBtnRef}
                type="button"
                onClick={() => {
                  setConfigFeedback(null);
                  setShowConfig(true);
                }}
                aria-expanded={showConfig}
                aria-controls="contract-config-modal"
                className={`w-full flex items-center gap-3 px-3.5 min-h-[44px] text-[13px] rounded-xl transition-colors ${
                  showConfig ? 'ta-rail-item-active' : 'ta-rail-item'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Smart Contract</span>
              </button>
            </div>
          )}
        </aside>

        {/* Main Workspace Column */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-white">
          {/* Top Utility Bar - exact 64px (h-16) box-border matching sidebar header */}
          <header className="ta-topbar h-16 shrink-0 sticky top-0 z-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 box-border print:hidden">
            {/* Left: Mobile brand only (desktop topbar left stays clean) */}
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                to="/"
                className="flex lg:hidden items-center gap-2 min-h-[44px] shrink-0"
                aria-label="TrustAudit, kembali ke dasbor"
              >
                <VaultMark size={30} />
                <span className="font-head font-semibold text-lg text-[#033B40]">
                  TrustAudit
                </span>
              </Link>
            </div>

            {/* Desktop Right Utilities */}
            <div className="hidden lg:flex items-center gap-3 shrink-0">
              {account ? (
                <div
                  className="inline-flex items-center gap-2 min-h-[38px] px-3 rounded-full ta-badge-lilac text-xs"
                  title={`Wallet terhubung: ${account}`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: '#19C897' }}
                    aria-hidden="true"
                  />
                  <span className="font-mono font-semibold">
                    {account.slice(0, 6)}...{account.slice(-4)}
                  </span>
                  {chainId && (
                    <span
                      className="px-2 py-0.5 text-[11px] font-sans font-semibold rounded-md"
                      style={{
                        backgroundColor: '#FFFFFF',
                        color: '#033B40',
                        border: '1px solid #7BDCC0',
                      }}
                    >
                      {getNetworkLabel(chainId)}
                    </span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={connectWallet}
                  disabled={isConnecting}
                  className="inline-flex items-center gap-2 min-h-[38px] px-4 text-xs font-semibold rounded-full ta-btn-primary disabled:opacity-60"
                >
                  <Wallet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isConnecting ? 'Menghubungkan...' : 'Hubungkan Wallet'}</span>
                </button>
              )}

              {user && (
                <div className="flex items-center gap-2.5 pl-3 border-l border-[#E5EBEE]">
                  <UserCircle2 className="w-6 h-6 text-[#586A73] shrink-0" aria-hidden="true" />
                  <div className="leading-tight max-w-[160px]">
                    <div className="text-xs font-semibold text-[#1E2D34] truncate">
                      {user.nama}
                    </div>
                    <span
                      className={`inline-block mt-0.5 px-1.5 py-0.5 text-[10px] font-semibold rounded ${roleMeta.cls}`}
                    >
                      {roleMeta.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Keluar dari sistem"
                    title="Keluar"
                    className="inline-grid place-items-center w-9 h-9 rounded-lg ta-btn-outline ta-logout-btn"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {/* Mobile & Tablet Menu Button */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                ref={menuBtnRef}
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-drawer"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full ta-btn-primary text-sm font-semibold"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
                <span>Menu</span>
              </button>
            </div>
          </header>

          {/* Inline wallet connection error (di luar header agar tinggi header selalu tepat 64px) */}
          {walletError && (
            <div role="alert" className="ta-alert-danger border-x-0 border-t-0 shrink-0 print:hidden">
              <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3 text-xs font-semibold">
                <span>{walletError}</span>
                <button
                  type="button"
                  onClick={clearWalletError}
                  className="underline shrink-0 min-h-[28px] px-1"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {/* Scrollable Page Content Area (stable scrollbar gutter = zero layout jump) */}
          <div
            ref={mainScrollRef}
            className="flex-1 min-h-0 lg:overflow-y-auto print:overflow-visible"
            style={{ scrollbarGutter: 'stable' }}
          >
            <main
              id="main-content"
              tabIndex={-1}
              className="w-full max-w-[1160px] mx-auto px-4 sm:px-8 lg:px-10 py-6 sm:py-8 print:max-w-none print:p-0"
            >
              {children}
            </main>
          </div>
        </div>
      </div>

      {/* Signature Thin Mint Strip along bottom edge */}
      <div className="h-1.5 w-full ta-mint-strip shrink-0 print:hidden" aria-hidden="true" />

      {/* Prominent Centered Modal Dialog for Admin Smart Contract Settings */}
      {showConfig && user?.role === 'admin' && (
        <div
          id="contract-config-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contract-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden"
        >
          <div
            className="fixed inset-0 ta-modal-backdrop"
            onClick={closeConfigModal}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl overflow-hidden ta-modal-card">
            <div className="ta-rail px-6 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-8 h-8 rounded-lg inline-grid place-items-center shrink-0"
                  style={{ backgroundColor: '#19C897', color: '#033B40' }}
                >
                  <Settings className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="contract-modal-title" className="font-head text-base font-semibold text-white">
                    Pengaturan Alamat Smart Contract
                  </h2>
                  <p className="text-[11px] text-[#A9C7CA]">
                    Target kontrak ITAuditTrail untuk transaksi &amp; verifikasi on-chain
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeConfigModal}
                aria-label="Tutup pengaturan Smart Contract"
                className="w-9 h-9 rounded-lg inline-grid place-items-center ta-btn-vault-ghost shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveContract} className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="contract-addr-modal"
                  className="block text-xs font-semibold text-[#1E2D34] mb-1.5"
                >
                  Alamat Smart Contract (42 karakter hex)
                </label>
                <input
                  ref={configInputRef}
                  id="contract-addr-modal"
                  type="text"
                  value={inputAddress}
                  onChange={(e) => {
                    setInputAddress(e.target.value);
                    if (configFeedback) setConfigFeedback(null);
                  }}
                  placeholder="0x..."
                  className="w-full min-h-[44px] text-xs font-mono px-3.5 py-2.5 rounded-lg ta-input"
                />
                <p className="text-[11px] text-[#586A73] mt-1.5 leading-relaxed">
                  Pastikan alamat cocok dengan jaringan MetaMask yang aktif (Hardhat Lokal atau Sepolia Testnet).
                </p>
              </div>

              {configFeedback && (
                <div
                  role={configFeedback.type === 'error' ? 'alert' : 'status'}
                  className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                    configFeedback.type === 'error' ? 'ta-alert-danger' : 'ta-alert-ok'
                  }`}
                >
                  {configFeedback.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{configFeedback.text}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeConfigModal}
                  className="min-h-[44px] px-5 text-xs font-semibold rounded-full ta-btn-outline"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-6 text-xs font-semibold rounded-full ta-btn-primary"
                >
                  Simpan Alamat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Slide-Over Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          className="fixed inset-0 z-50 lg:hidden flex justify-end print:hidden"
        >
          <div
            className="fixed inset-0 ta-modal-backdrop"
            onClick={() => {
              setMobileOpen(false);
              menuBtnRef.current?.focus();
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-xs ta-rail h-full flex flex-col border-l border-white/10 overflow-y-auto">
            <div className="px-4 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <VaultMark size={30} />
                <span className="font-head font-semibold text-lg text-white">TrustAudit</span>
              </div>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  menuBtnRef.current?.focus();
                }}
                aria-label="Tutup menu"
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg ta-btn-vault-ghost"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Navigasi seluler" className="p-4 space-y-1.5 flex-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm ${
                        isActive ? 'ta-rail-item-active' : 'ta-rail-item'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

              <div className="pt-4 mt-4 border-t border-white/15 space-y-3">
                <div className="text-xs font-medium text-[#A9C7CA] px-1">Koneksi Wallet</div>
                {account ? (
                  <div className="p-3 rounded-xl ta-badge-lilac text-xs space-y-1">
                    <div className="font-mono font-semibold break-all">
                      {account.slice(0, 10)}...{account.slice(-6)}
                    </div>
                    {chainId && (
                      <div className="text-[11px] font-medium">
                        Jaringan: {getNetworkLabel(chainId)}
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={connectWallet}
                    disabled={isConnecting}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold rounded-full ta-btn-mint disabled:opacity-60"
                  >
                    <Wallet className="w-4 h-4" aria-hidden="true" />
                    <span>{isConnecting ? 'Menghubungkan...' : 'Hubungkan Wallet'}</span>
                  </button>
                )}
                {walletError && (
                  <p role="alert" className="p-2.5 rounded-lg ta-alert-danger text-xs font-medium">
                    {walletError}
                  </p>
                )}
              </div>

              {user?.role === 'admin' && (
                <div className="pt-4 mt-4 border-t border-white/15">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setConfigFeedback(null);
                      setShowConfig(true);
                    }}
                    className="w-full flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm ta-rail-item"
                  >
                    <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Smart Contract</span>
                  </button>
                </div>
              )}
            </nav>

            {user && (
              <div className="p-4 border-t border-white/15 space-y-3 shrink-0">
                <div>
                  <div className="text-sm font-semibold text-white truncate">{user.nama}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-2 py-0.5 text-[11px] font-semibold rounded ${roleMeta.cls}`}>
                      {roleMeta.label}
                    </span>
                    <span className="text-xs text-[#A9C7CA] truncate">{user.email}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-full ta-btn-danger-soft text-sm font-semibold"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Keluar dari Sistem</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
