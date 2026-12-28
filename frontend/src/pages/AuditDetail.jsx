import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWeb3 } from '../context/Web3Context';
import RiskBadge from '../components/RiskBadge';
import HashDiffView from '../components/HashDiffView';
import { verifyAuditSignature } from '../utils/eip712';
import {
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Copy,
  Check,
  RefreshCw,
  PenTool,
  RotateCcw,
  FlaskConical,
  History,
} from 'lucide-react';

function formatDateTime(value) {
  if (!value) return 'Waktu tidak tercatat';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Waktu tidak valid';
  return d.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

export default function AuditDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const {
    account,
    isMetaMaskAvailable,
    recordAuditOnChain,
    verifyAuditOnChain,
    signAuditTypedData,
  } = useWeb3();

  const [audit, setAudit] = useState(null);
  const [accessError, setAccessError] = useState('');
  const [loading, setLoading] = useState(true);
  const [verificationResult, setVerificationResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [tamperLoading, setTamperLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [confirmTamperOpen, setConfirmTamperOpen] = useState(false);
  const [recordLoading, setRecordLoading] = useState(false);
  const [signLoading, setSignLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

  // Tamper Lab interactive controls
  const [tamperMode, setTamperMode] = useState('single_char');
  const [fakeRiskTarget, setFakeRiskTarget] = useState('rendah');
  const [customDeskripsi, setCustomDeskripsi] = useState('');
  const [customAset, setCustomAset] = useState('');

  const fetchDetail = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setAccessError('');
    try {
      const res = await fetch(`/api/audits/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setAudit(data.data);
        setCustomDeskripsi(data.data.deskripsi || '');
        setCustomAset(data.data.sistemAset || '');
        const currentRisk = String(data.data.tingkatRisiko || 'rendah').toLowerCase();
        setFakeRiskTarget(currentRisk === 'rendah' ? 'sedang' : 'rendah');
      } else {
        setAudit(null);
        setAccessError(data.message || 'Rekaman audit tidak ditemukan.');
      }
    } catch (e) {
      setAccessError('Gagal menghubungi server backend. Pastikan server port 5000 berjalan.');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  useEffect(() => {
    if (!confirmTamperOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setConfirmTamperOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirmTamperOpen]);

  // Verifikasi tanda tangan EIP-712 secara matematis di sisi client (selalu up-to-date terhadap isi DB)
  const signatureCheck = useMemo(() => {
    if (!audit) return null;
    return verifyAuditSignature(audit, audit.signatureProof);
  }, [audit]);

  const handleVerify = async () => {
    setVerifying(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/audits/${id}/verify`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.success) {
        setActionFeedback({
          type: 'error',
          text: data.message || 'Gagal memverifikasi integritas rekaman.',
        });
        return;
      }

      let onChain = null;
      if (isMetaMaskAvailable && data.blockchainStatus?.tercatat) {
        onChain = await verifyAuditOnChain(data.auditId, data.currentCalculatedHash);
      }

      const verifiedOnChain = Boolean(onChain?.success);
      const isValidFinal = verifiedOnChain ? onChain.isValid : data.isInternallyConsistent;
      const sigVerification = verifyAuditSignature(
        data.entrySnapshot || audit,
        data.signatureProof
      );

      setVerificationResult({
        ...data,
        verificationSource: verifiedOnChain ? 'onchain' : 'offchain_fallback',
        isValidFinal,
        referenceHash: verifiedOnChain ? onChain.onChainHash : data.originalHash,
        onChainRecorder: verifiedOnChain ? onChain.recorder : null,
        onChainTimestamp: verifiedOnChain ? onChain.timestamp : null,
        signatureVerification: sigVerification,
        onChainNote: !verifiedOnChain
          ? onChain?.error ||
            (!data.blockchainStatus?.tercatat
              ? 'Rekaman belum ditransaksikan ke Smart Contract.'
              : 'MetaMask atau node lokal belum aktif; menggunakan fallback hash basis data tersimpan.')
          : null,
      });
    } catch (e) {
      setActionFeedback({
        type: 'error',
        text: 'Terjadi kesalahan saat menghubungi server verifikasi.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleSignEip712 = async () => {
    if (!account) {
      setActionFeedback({
        type: 'warn',
        text: 'Hubungkan wallet MetaMask terlebih dahulu melalui tombol di bilah navigasi atas.',
      });
      return;
    }

    setSignLoading(true);
    setActionFeedback(null);
    try {
      const sigResult = await signAuditTypedData(audit);
      const res = await fetch(`/api/audits/${audit.auditId}/signature`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          signature: sigResult.signature,
          signerAddress: sigResult.signerAddress,
          chainId: sigResult.chainId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan tanda tangan EIP-712 ke server.');
      }
      setActionFeedback({
        type: 'success',
        text: `Catatan #${audit.auditId} berhasil ditandatangani secara kriptografis (EIP-712) oleh wallet ${sigResult.signerAddress.slice(0, 8)}...${sigResult.signerAddress.slice(-4)}.`,
      });
      await fetchDetail();
      if (verificationResult) {
        await handleVerify();
      }
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text: 'Gagal menandatangani catatan: ' + (err?.shortMessage || err?.message || err),
      });
    } finally {
      setSignLoading(false);
    }
  };

  const handleSimulateTamper = async () => {
    setTamperLoading(true);
    setActionFeedback(null);
    try {
      const payload = { mode: tamperMode };
      if (tamperMode === 'downgrade_risk') {
        payload.fakeTingkatRisiko = fakeRiskTarget;
      } else if (tamperMode === 'custom') {
        payload.fakeDeskripsi =
          customDeskripsi.trim() && customDeskripsi.trim() !== audit.deskripsi.trim()
            ? customDeskripsi.trim()
            : audit.deskripsi + ' [MODIFIKASI ILEGAL: Log diubah untuk simulasi]';
        if (customAset.trim() && customAset.trim() !== audit.sistemAset.trim()) {
          payload.fakeSistemAset = customAset.trim();
        }
      }

      const res = await fetch(`/api/audits/${id}/tamper`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setConfirmTamperOpen(false);
        setActionFeedback({
          type: 'warn',
          text: 'Simulasi manipulasi basis data dijalankan. Verifikasi forensik langsung diperbarui di bawah.',
        });
        await fetchDetail();
        await handleVerify();
      } else {
        setActionFeedback({
          type: 'error',
          text: data.message || 'Simulasi manipulasi gagal dijalankan.',
        });
      }
    } catch (e) {
      setActionFeedback({
        type: 'error',
        text: 'Gagal menghubungi server untuk simulasi manipulasi.',
      });
    } finally {
      setTamperLoading(false);
    }
  };

  const handleRestoreOriginal = async () => {
    setRestoreLoading(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/audits/${id}/restore`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionFeedback({
          type: 'success',
          text: 'Data berhasil dipulihkan ke baseline asli. Integritas SHA-256 dan tanda tangan EIP-712 kembali valid.',
        });
        await fetchDetail();
        await handleVerify();
      } else {
        setActionFeedback({
          type: 'error',
          text: data.message || 'Gagal memulihkan data asli.',
        });
      }
    } catch (e) {
      setActionFeedback({
        type: 'error',
        text: 'Gagal menghubungi server untuk pemulihan data.',
      });
    } finally {
      setRestoreLoading(false);
    }
  };

  const handleRecordToBlockchain = async () => {
    if (!account) {
      setActionFeedback({
        type: 'warn',
        text: 'Hubungkan wallet MetaMask terlebih dahulu melalui tombol di bilah navigasi atas.',
      });
      return;
    }

    setRecordLoading(true);
    setActionFeedback(null);
    try {
      const receipt = await recordAuditOnChain(audit.auditId, audit.dataHash);
      const res = await fetch(`/api/audits/${audit.auditId}/blockchain`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          txHash: receipt.txHash,
          blockNumber: receipt.blockNumber,
          recorderWallet: receipt.recorder,
        }),
      });
      if (!res.ok) {
        throw new Error('Transaksi berhasil di blockchain, tetapi gagal memperbarui server.');
      }
      setActionFeedback({
        type: 'success',
        text: `Rekaman #${audit.auditId} berhasil dikunci di blockchain (Blok #${receipt.blockNumber}).`,
      });
      fetchDetail();
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text: 'Gagal mencatat ke blockchain: ' + (err?.shortMessage || err?.message || err),
      });
    } finally {
      setRecordLoading(false);
    }
  };

  const copyToClipboard = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch (e) {
      setActionFeedback({
        type: 'error',
        text: 'Browser menolak akses clipboard. Silakan salin nilai secara manual.',
      });
    }
  };

  if (loading) {
    return (
      <div role="status" className="flex flex-col items-center justify-center gap-3 py-20 text-[#535E5B]">
        <div
          className="animate-spin rounded-full h-8 w-8 border-2 border-[#E5EBEE] border-t-[#0F3238]"
          aria-hidden="true"
        />
        <span className="text-sm font-medium">Memuat detail rekaman audit #{id}...</span>
      </div>
    );
  }

  if (!audit) {
    return (
      <div role="alert" className="max-w-xl mx-auto ta-card rounded-2xl p-8 text-center space-y-4">
        <h1 className="font-head text-xl font-medium text-[#10292D]">Rekaman Tidak Tersedia</h1>
        <p className="text-sm text-[#535E5B]">{accessError || 'Rekaman audit tidak ditemukan.'}</p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={fetchDetail}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-outline"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Muat Ulang</span>
          </button>
          <Link
            to="/audits"
            className="inline-flex items-center min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-primary"
          >
            Kembali ke Daftar Audit
          </Link>
        </div>
      </div>
    );
  }

  const activeForensic = verificationResult?.forensic || audit.forensic || null;
  const canRestoreEntry = Boolean(activeForensic?.canRestore);
  const canSignEntry =
    user?.role !== 'auditor' && audit.integrityValid !== false && !audit.signatureProof?.signed;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E5EBEE]">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/audits')}
            aria-label="Kembali ke Daftar Audit"
            className="inline-grid place-items-center min-w-[44px] min-h-[44px] rounded-lg ta-btn-outline shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="font-mono text-xs font-semibold ta-badge-lilac px-2.5 py-0.5 rounded-md">
                #{audit.auditId}
              </span>
              <span className="text-xs text-[#535E5B]">{audit.kategori}</span>
              {signatureCheck?.status === 'valid' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ta-badge-green">
                  <PenTool className="w-3 h-3" aria-hidden="true" />
                  <span>EIP-712 Valid</span>
                </span>
              )}
              {signatureCheck?.status === 'invalid' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ta-badge-red">
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  <span>EIP-712 Tidak Cocok</span>
                </span>
              )}
            </div>
            <h1 className="font-head text-2xl sm:text-3xl font-medium text-[#10292D] tracking-[-0.025em] leading-snug">
              {audit.namaAktivitas}
            </h1>
            <p className="text-xs text-[#535E5B] mt-1">
              Dicatat oleh {audit.pencatat?.nama} pada{' '}
              {new Date(audit.tanggalAktivitas).toLocaleString('id-ID', {
                dateStyle: 'full',
                timeStyle: 'medium',
              })}
            </p>
          </div>
        </div>

        {user?.role !== 'staf_it' && (
          <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
            {canRestoreEntry && (
              <button
                type="button"
                onClick={handleRestoreOriginal}
                disabled={restoreLoading}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold rounded-full ta-btn-success disabled:opacity-60"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{restoreLoading ? 'Memulihkan...' : 'Pulihkan Data Asli'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleVerify}
              disabled={verifying}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-primary disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{verifying ? 'Memeriksa...' : 'Verifikasi Integritas'}</span>
            </button>
          </div>
        )}
      </div>

      {actionFeedback && (
        <div
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-xl text-sm font-medium flex items-start justify-between gap-3 ${
            actionFeedback.type === 'error'
              ? 'ta-alert-danger'
              : actionFeedback.type === 'warn'
              ? 'ta-alert-warn'
              : 'ta-alert-ok'
          }`}
        >
          <span>{actionFeedback.text}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-xs underline shrink-0 min-h-[28px]"
          >
            Tutup
          </button>
        </div>
      )}

      {verificationResult && (
        <section
          role="status"
          aria-live="polite"
          className={`p-5 sm:p-6 rounded-2xl space-y-5 ${
            verificationResult.isValidFinal ? 'ta-alert-ok' : 'ta-alert-danger'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {verificationResult.isValidFinal ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
              )}
              <h2 className="font-head text-lg font-semibold">
                {verificationResult.isValidFinal
                  ? 'Data Valid dan Asli'
                  : 'Terdeteksi Manipulasi Data'}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold ta-badge-neutral">
                {verificationResult.verificationSource === 'onchain'
                  ? 'Sumber: Smart Contract On-Chain'
                  : 'Sumber: Fallback Hash DB Lokal'}
              </span>
              {!verificationResult.isValidFinal && verificationResult.forensic?.hashDiff && (
                <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold ta-badge-red">
                  Efek Avalanche: {verificationResult.forensic.hashDiff.changedChars}/
                  {verificationResult.forensic.hashDiff.totalChars} hex berubah (
                  {verificationResult.forensic.hashDiff.changedPercent}%)
                </span>
              )}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#10292D]">
            {verificationResult.isValidFinal
              ? verificationResult.verificationSource === 'onchain'
                ? 'Data di basis data saat ini identik dengan sidik jari SHA-256 yang dibaca langsung dari Smart Contract Ethereum.'
                : 'Data di basis data konsisten dengan hash SHA-256 awal yang tercatat saat entri dibuat.'
              : 'Nilai hash data saat ini berbeda dari hash referensi asli. Perubahan pada satu huruf sekalipun mengubah mayoritas karakter hash SHA-256.'}
          </p>

          {verificationResult.onChainNote && (
            <p className="text-xs text-[#535E5B]">{verificationResult.onChainNote}</p>
          )}

          {/* Ringkasan Hash + Avalanche Highlight (fokus khusus hasil uji hash, tanpa duplikasi kartu di bawah) */}
          <div className="p-4 bg-white rounded-xl border border-[#E5EBEE] font-mono text-xs space-y-3 overflow-x-auto text-[#10292D]">
            <div>
              <span className="font-sans font-medium text-[#535E5B] block mb-1">
                {verificationResult.verificationSource === 'onchain'
                  ? 'Hash di Smart Contract (On-Chain)'
                  : 'Hash Referensi Tersimpan (Basis Data)'}
              </span>
              <span className="break-all">{verificationResult.referenceHash}</span>
            </div>
            <div>
              <span className="font-sans font-medium text-[#535E5B] block mb-1">
                Hash Dihitung Ulang dari Basis Data Saat Ini{' '}
                {!verificationResult.isValidFinal && (
                  <span className="font-normal text-[#991B1B]">
                    (karakter merah = berbeda dari hash asli)
                  </span>
                )}
              </span>
              <HashDiffView
                referenceHash={verificationResult.referenceHash}
                currentHash={verificationResult.currentCalculatedHash}
                isValid={verificationResult.isValidFinal}
              />
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 ta-card rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="font-head text-lg font-medium text-[#10292D] pb-3 border-b border-[#E5EBEE]">
            Informasi Operasional
          </h2>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm pb-5 border-b border-[#E5EBEE]">
            <div>
              <dt className="text-xs font-medium text-[#535E5B]">Kategori</dt>
              <dd className="font-medium text-[#10292D] mt-1">{audit.kategori}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#535E5B] mb-1">Tingkat Risiko</dt>
              <dd>
                <RiskBadge risk={audit.tingkatRisiko} />
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#535E5B]">Sistem atau Target Aset</dt>
              <dd className="font-mono text-xs font-medium text-[#10292D] mt-1 break-all">
                {audit.sistemAset}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#535E5B]">Referensi SOP atau Tiket</dt>
              <dd className="font-mono text-xs text-[#10292D] mt-1 break-all">
                {audit.catatanTambahan || '-'}
              </dd>
            </div>
          </dl>

          <div>
            <h3 className="text-xs font-medium text-[#535E5B] mb-2">Deskripsi Teknis Lengkap</h3>
            <div className="p-4 bg-[#F4F7F8] border border-[#E5EBEE] rounded-xl text-sm text-[#10292D] leading-relaxed break-words">
              {audit.deskripsi}
            </div>
          </div>

          <div className="p-5 ta-vault-panel rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold ta-vault-gold">
                Sidik Jari Digital (Hash SHA-256)
              </h3>
              <button
                type="button"
                onClick={() => copyToClipboard(audit.dataHash, 'hash')}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 text-xs font-semibold rounded-full ta-btn-lilac"
              >
                {copiedKey === 'hash' ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedKey === 'hash' ? 'Tersalin' : 'Salin Hash'}</span>
              </button>
            </div>
            <div className="font-mono text-xs break-all leading-relaxed">{audit.dataHash}</div>
          </div>

          {/* Kartu Bukti Tanda Tangan Pelapor (EIP-712 Non-Repudiation) */}
          <div className="p-5 bg-[#F4F7F8] border border-[#E5EBEE] rounded-xl space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-head text-base font-medium text-[#10292D] flex items-center gap-2">
                <PenTool className="w-4 h-4" style={{ color: '#066C63' }} aria-hidden="true" />
                <span>Tanda Tangan Pelapor (EIP-712 Non-Repudiation)</span>
              </h3>
              {signatureCheck?.status === 'valid' ? (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-green">
                  Valid Secara Matematis
                </span>
              ) : signatureCheck?.status === 'invalid' ? (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-red">
                  Tanda Tangan Tidak Cocok
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-neutral">
                  Belum Ditandatangani
                </span>
              )}
            </div>

            <p className="text-xs text-[#535E5B] leading-relaxed">{signatureCheck?.reason}</p>

            {audit.signatureProof?.signed ? (
              <div className="p-3.5 bg-white border border-[#E5EBEE] rounded-lg space-y-2.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[#535E5B] block mb-0.5">Wallet Penanda Tangan</span>
                    <span className="font-mono text-[11px] text-[#10292D] break-all">
                      {audit.signatureProof.signerAddress}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#535E5B] block mb-0.5">
                      Hasil Pemulihan Kriptografis (ecrecover)
                    </span>
                    <span
                      className="font-mono text-[11px] font-semibold break-all"
                      style={{
                        color: signatureCheck?.status === 'valid' ? '#14532D' : '#991B1B',
                      }}
                    >
                      {signatureCheck?.recoveredAddress || '-'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5EBEE]">
                  <span className="text-[11px] text-[#535E5B]">
                    Skema: {audit.signatureProof.scheme || 'EIP-712'} · Chain ID:{' '}
                    {audit.signatureProof.chainId || '-'} ·{' '}
                    {formatDateTime(audit.signatureProof.signedAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(audit.signatureProof.signature, 'sig')}
                    className="inline-flex items-center gap-1 min-h-[32px] px-3 rounded-full text-[11px] font-semibold ta-btn-outline"
                  >
                    {copiedKey === 'sig' ? (
                      <Check className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{copiedKey === 'sig' ? 'Tersalin' : 'Salin Signature'}</span>
                  </button>
                </div>
              </div>
            ) : (
              canSignEntry && (
                <button
                  type="button"
                  onClick={handleSignEip712}
                  disabled={signLoading}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 text-xs font-semibold rounded-full ta-btn-primary disabled:opacity-60"
                >
                  <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {signLoading
                      ? 'Menunggu Tanda Tangan MetaMask...'
                      : 'Tandatangani Catatan Ini (EIP-712, Gratis Gas)'}
                  </span>
                </button>
              )
            )}
          </div>

          {/* Panel Garis Waktu Forensik & Diff Perubahan (Satu Sumber Tunggal, Tanpa Duplikasi) */}
          <div className="p-5 bg-[#F4F7F8] border border-[#E5EBEE] rounded-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-head text-base font-medium text-[#10292D] flex items-center gap-2">
                <History className="w-4 h-4" style={{ color: '#066C63' }} aria-hidden="true" />
                <span>Jejak Forensik &amp; Garis Waktu Kejadian</span>
              </h3>
              {audit.integrityValid === false ? (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-red">
                  Terdeteksi Perubahan
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-green">
                  Integritas Utuh
                </span>
              )}
            </div>

            {!activeForensic ? (
              <div role="alert" className="p-3.5 rounded-lg ta-alert-warn text-xs leading-relaxed">
                Data Garis Waktu Forensik belum dikirim oleh server backend. Tutup dan jalankan ulang server backend (port 5000) agar fitur Garis Waktu Forensik, Perbandingan Sebelum vs Sesudah, dan EIP-712 aktif.
              </div>
            ) : (
              <div className="space-y-3">
                {activeForensic.changedFields?.length > 0 && (
                  <div className="p-3.5 bg-white border border-[#E5EBEE] rounded-lg space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#10292D]">
                        Perbandingan Kolom Berubah (Sebelum vs Sesudah)
                      </span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold ta-badge-red">
                        {activeForensic.changedFields.length} kolom berubah
                      </span>
                    </div>
                    {activeForensic.changedFields.map((diff) => (
                      <div key={diff.field} className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-lg ta-diff-before break-words">
                          <span className="block text-[11px] font-semibold uppercase mb-0.5">
                            {diff.label} (Asli)
                          </span>
                          <span>{diff.before}</span>
                        </div>
                        <div className="p-2.5 rounded-lg ta-diff-after break-words">
                          <span className="block text-[11px] font-semibold uppercase mb-0.5">
                            {diff.label} (Saat Ini di DB)
                          </span>
                          <span>{diff.after}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeForensic.timeline?.length > 0 && (
                  <ol className="space-y-2 text-xs">
                    {activeForensic.timeline.map((step) => (
                      <li
                        key={step.key}
                        className="flex flex-col sm:flex-row sm:items-start justify-between gap-1.5 p-3 rounded-lg bg-white border border-[#E5EBEE]"
                      >
                        <div className="space-y-1 min-w-0">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                              step.status === 'danger'
                                ? 'ta-badge-red'
                                : step.status === 'ok'
                                ? 'ta-badge-green'
                                : 'ta-badge-neutral'
                            }`}
                          >
                            {step.label}
                          </span>
                          <p className="text-[#535E5B] break-words">{step.detail}</p>
                        </div>
                        <span className="font-mono text-[11px] text-[#535E5B] shrink-0">
                          {formatDateTime(step.timestamp)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        </section>

        <aside className="lg:col-span-4 space-y-5">
          <section className="ta-vault-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-head text-lg font-medium">Bukti On-Chain</h2>

            {audit.blockchain?.tercatat ? (
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded-xl flex items-center gap-2 font-semibold ta-badge-green">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Terkunci di Jaringan Ethereum</span>
                </div>

                <div>
                  <span className="ta-vault-muted block mb-0.5">Nomor Blok</span>
                  <span className="font-mono text-base font-semibold ta-vault-gold">
                    {audit.blockchain.blockNumber ? `#${audit.blockchain.blockNumber}` : '-'}
                  </span>
                </div>

                <div>
                  <span className="ta-vault-muted block mb-1">Transaction Hash</span>
                  <div
                    className="font-mono text-[11px] break-all p-3 rounded-lg"
                    style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
                  >
                    {audit.blockchain.txHash || '-'}
                  </div>
                </div>

                <div>
                  <span className="ta-vault-muted block mb-1">Alamat Wallet Pencatat</span>
                  <div className="font-mono text-[11px] ta-vault-muted break-all">
                    {audit.blockchain.recorderWallet || '-'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ta-badge-yellow">
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Belum Tercatat ke Blockchain</span>
                </div>
                <p className="text-xs ta-vault-muted leading-relaxed">
                  Data baru tersimpan di basis data lokal. Catatkan ke Smart Contract untuk mengunci integritasnya.
                </p>
                {user?.role !== 'auditor' && (
                  <button
                    type="button"
                    onClick={handleRecordToBlockchain}
                    disabled={recordLoading}
                    className="w-full min-h-[44px] px-4 text-sm font-semibold rounded-full ta-btn-lilac disabled:opacity-60"
                  >
                    {recordLoading ? 'Mengirim Transaksi...' : 'Catatkan ke Blockchain'}
                  </button>
                )}
              </div>
            )}
          </section>

          {user?.role !== 'staf_it' && (
            <section className="ta-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-head text-base font-medium text-[#10292D] flex items-center gap-2">
                  <FlaskConical className="w-4 h-4" style={{ color: '#066C63' }} aria-hidden="true" />
                  <span>Tamper Lab (Simulasi Forensik)</span>
                </h2>
                {audit.integrityValid === false && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold ta-badge-red">
                    Termodifikasi
                  </span>
                )}
              </div>

              <p className="text-xs text-[#535E5B] leading-relaxed">
                Pilih skenario manipulasi basis data lokal tanpa menyentuh blockchain untuk menguji deteksi SHA-256 dan tanda tangan EIP-712.
              </p>

              <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Pilih skenario simulasi manipulasi">
                <button
                  type="button"
                  role="radio"
                  aria-checked={tamperMode === 'single_char'}
                  onClick={() => {
                    setTamperMode('single_char');
                    setConfirmTamperOpen(false);
                  }}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-left text-xs font-semibold ${
                    tamperMode === 'single_char' ? 'ta-tab-pill-active' : 'ta-tab-pill'
                  }`}
                >
                  1. Ubah 1 Karakter (Uji Efek Avalanche SHA-256)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={tamperMode === 'downgrade_risk'}
                  onClick={() => {
                    setTamperMode('downgrade_risk');
                    setConfirmTamperOpen(false);
                  }}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-left text-xs font-semibold ${
                    tamperMode === 'downgrade_risk' ? 'ta-tab-pill-active' : 'ta-tab-pill'
                  }`}
                >
                  2. Samarkan Tingkat Risiko
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={tamperMode === 'custom'}
                  onClick={() => {
                    setTamperMode('custom');
                    setConfirmTamperOpen(false);
                  }}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-left text-xs font-semibold ${
                    tamperMode === 'custom' ? 'ta-tab-pill-active' : 'ta-tab-pill'
                  }`}
                >
                  3. Edit Deskripsi atau Aset Bebas
                </button>
              </div>

              {tamperMode === 'downgrade_risk' && (
                <div>
                  <label
                    htmlFor="tamper-risk-select"
                    className="block text-xs font-medium text-[#535E5B] mb-1"
                  >
                    Ubah Tingkat Risiko Menjadi
                  </label>
                  <select
                    id="tamper-risk-select"
                    value={fakeRiskTarget}
                    onChange={(e) => setFakeRiskTarget(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-xs rounded-lg ta-input"
                  >
                    <option value="rendah">Rendah (Low)</option>
                    <option value="sedang">Sedang (Medium)</option>
                    <option value="tinggi">Tinggi (High)</option>
                    <option value="kritis">Kritis (Critical)</option>
                  </select>
                </div>
              )}

              {tamperMode === 'custom' && (
                <div className="space-y-2.5">
                  <div>
                    <label
                      htmlFor="tamper-custom-aset"
                      className="block text-xs font-medium text-[#535E5B] mb-1"
                    >
                      Aset Sistem Palsu (opsional)
                    </label>
                    <input
                      id="tamper-custom-aset"
                      type="text"
                      value={customAset}
                      onChange={(e) => setCustomAset(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 text-xs rounded-lg ta-input font-mono"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="tamper-custom-desc"
                      className="block text-xs font-medium text-[#535E5B] mb-1"
                    >
                      Deskripsi Palsu di Basis Data
                    </label>
                    <textarea
                      id="tamper-custom-desc"
                      rows={3}
                      value={customDeskripsi}
                      onChange={(e) => setCustomDeskripsi(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg ta-input"
                    />
                  </div>
                </div>
              )}

              {!confirmTamperOpen ? (
                <button
                  type="button"
                  onClick={() => setConfirmTamperOpen(true)}
                  className="w-full min-h-[44px] px-4 text-xs font-semibold rounded-full ta-btn-danger-soft"
                >
                  Jalankan Simulasi Manipulasi
                </button>
              ) : (
                <div
                  role="region"
                  aria-label="Konfirmasi simulasi manipulasi data"
                  className="p-3.5 ta-alert-danger rounded-xl space-y-3"
                >
                  <p className="text-xs font-medium leading-relaxed">
                    Data rekaman #{audit.auditId} di basis data lokal akan diubah sesuai skenario pilihan Anda. Lanjutkan?
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={handleSimulateTamper}
                      disabled={tamperLoading}
                      className="flex-1 min-h-[44px] px-3 text-xs font-semibold rounded-full ta-btn-danger disabled:opacity-60"
                    >
                      {tamperLoading ? 'Memproses...' : 'Ya, Ubah DB'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTamperOpen(false)}
                      disabled={tamperLoading}
                      className="flex-1 min-h-[44px] px-3 text-xs font-semibold rounded-full ta-btn-outline"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {canRestoreEntry && (
                <div className="pt-3 border-t border-[#E5EBEE] space-y-2">
                  <p className="text-[11px] text-[#535E5B]">
                    Selesai demo pengujian? Kembalikan isi basis data ke snapshot asli sebelum simulasi.
                  </p>
                  <button
                    type="button"
                    onClick={handleRestoreOriginal}
                    disabled={restoreLoading}
                    className="w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-xs font-semibold rounded-full ta-btn-success disabled:opacity-60"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{restoreLoading ? 'Memulihkan...' : 'Pulihkan Data Asli (Reset Demo)'}</span>
                  </button>
                </div>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
