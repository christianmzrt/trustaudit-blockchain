import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Search, RefreshCw, Layers, PenTool } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWeb3 } from '../context/Web3Context';
import { Navigate, Link } from 'react-router-dom';
import HashDiffView from '../components/HashDiffView';
import { verifyAuditSignature } from '../utils/eip712';

export default function VerifyAudit() {
  const { user, token } = useAuth();
  const { isMetaMaskAvailable, verifyAuditOnChain } = useWeb3();
  const [auditId, setAuditId] = useState('');
  const [singleResult, setSingleResult] = useState(null);
  const [singleLoading, setSingleLoading] = useState(false);

  const [batchResults, setBatchResults] = useState([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchSummary, setBatchSummary] = useState(null);
  const [batchError, setBatchError] = useState('');

  if (user && user.role === 'staf_it') {
    return <Navigate to="/audits" replace />;
  }

  const verifySingleEntryWithOnChain = async (targetId) => {
    const res = await fetch(`/api/audits/${targetId}/verify`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, message: data.message || 'Entri audit tidak ditemukan.' };
    }

    let onChain = null;
    if (isMetaMaskAvailable && data.blockchainStatus?.tercatat) {
      onChain = await verifyAuditOnChain(data.auditId, data.currentCalculatedHash);
    }

    const verifiedOnChain = Boolean(onChain?.success);
    const sigCheck = verifyAuditSignature(data.entrySnapshot || {}, data.signatureProof);

    return {
      ...data,
      verificationSource: verifiedOnChain ? 'onchain' : 'offchain_fallback',
      isValidFinal: verifiedOnChain ? onChain.isValid : data.isInternallyConsistent,
      referenceHash: verifiedOnChain ? onChain.onChainHash : data.originalHash,
      signatureVerification: sigCheck,
      onChainNote: !verifiedOnChain
        ? onChain?.error ||
          (!data.blockchainStatus?.tercatat
            ? 'Entri belum dicatat ke Smart Contract.'
            : 'MetaMask atau node lokal belum aktif; menggunakan fallback hash basis data.')
        : null,
    };
  };

  const handleVerifySingle = async (e) => {
    e.preventDefault();
    if (!auditId) return;

    setSingleLoading(true);
    setSingleResult(null);

    try {
      const result = await verifySingleEntryWithOnChain(auditId);
      setSingleResult(result);
    } catch (e) {
      setSingleResult({ success: false, message: 'Gagal menghubungi server verifikasi.' });
    } finally {
      setSingleLoading(false);
    }
  };

  const handleRunBatchVerification = async () => {
    setBatchLoading(true);
    setBatchError('');
    try {
      const res = await fetch('/api/audits?limit=100', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal mengambil daftar audit.');
      }

      const items = data.data;
      const verifiedList = [];
      let validCount = 0;
      let tamperedCount = 0;

      for (const item of items) {
        const vData = await verifySingleEntryWithOnChain(item.auditId);
        if (vData.success && vData.isValidFinal) {
          validCount++;
        } else {
          tamperedCount++;
        }
        verifiedList.push({
          auditId: item.auditId,
          namaAktivitas: item.namaAktivitas,
          sistemAset: item.sistemAset,
          isConsistent: Boolean(vData.success && vData.isValidFinal),
          verificationSource: vData.verificationSource || 'offchain_fallback',
          blockchainRecorded: item.blockchain?.tercatat,
          signatureStatus: vData.signatureVerification?.status || 'unsigned',
          changedFieldCount: vData.forensic?.changedFields?.length || 0,
        });
      }

      setBatchResults(verifiedList);
      setBatchSummary({
        total: items.length,
        valid: validCount,
        tampered: tamperedCount,
      });
    } catch (err) {
      setBatchError(err.message || 'Terjadi kesalahan saat memverifikasi seluruh rekaman.');
    } finally {
      setBatchLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="pb-6 border-b border-[#E5EBEE]">
        <h1 className="font-head text-3xl font-semibold text-[#1E2D34] tracking-[-0.025em]">
          Verifikasi Integritas
        </h1>
        <p className="text-sm text-[#586A73] mt-1">
          Bandingkan isi basis data saat ini dengan sidik jari SHA-256 Smart Contract dan tanda tangan pelapor EIP-712.
        </p>
      </div>

      <section className="ta-card rounded-2xl p-6 space-y-4">
        <h2 className="font-head text-lg font-medium text-[#10292D] flex items-center gap-2">
          <Search className="w-4 h-4" style={{ color: '#066C63' }} aria-hidden="true" />
          <span>Pemeriksaan Rekaman Tunggal</span>
        </h2>

        <form onSubmit={handleVerifySingle} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="verify-audit-id"
              className="block text-xs font-medium text-[#535E5B] mb-1.5"
            >
              Nomor ID Audit
            </label>
            <input
              id="verify-audit-id"
              type="number"
              min="1"
              value={auditId}
              onChange={(e) => setAuditId(e.target.value)}
              placeholder="Contoh: 1"
              required
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-lg ta-input font-mono placeholder:font-sans"
            />
          </div>
          <button
            type="submit"
            disabled={singleLoading}
            className="min-h-[44px] px-6 text-sm font-semibold rounded-full ta-btn-primary disabled:opacity-60 shrink-0"
          >
            {singleLoading ? 'Memeriksa...' : 'Verifikasi'}
          </button>
        </form>

        {singleResult && !singleResult.success && (
          <div
            role="alert"
            className="p-4 rounded-xl ta-alert-warn text-sm font-medium flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{singleResult.message}</span>
          </div>
        )}

        {singleResult && singleResult.success && (
          <div
            role="status"
            aria-live="polite"
            className={`p-5 rounded-xl space-y-4 ${
              singleResult.isValidFinal ? 'ta-alert-ok' : 'ta-alert-danger'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                {singleResult.isValidFinal ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Data Asli dan Tidak Berubah</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Peringatan: Data Berubah di Basis Data</span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-neutral">
                  {singleResult.verificationSource === 'onchain'
                    ? 'Smart Contract On-Chain'
                    : 'Fallback Hash DB Lokal'}
                </span>
                {!singleResult.isValidFinal && singleResult.forensic?.hashDiff && (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-red">
                    {singleResult.forensic.hashDiff.changedChars}/
                    {singleResult.forensic.hashDiff.totalChars} hex berubah (
                    {singleResult.forensic.hashDiff.changedPercent}%)
                  </span>
                )}
              </div>
            </div>

            {singleResult.onChainNote && (
              <p className="text-xs text-[#535E5B]">{singleResult.onChainNote}</p>
            )}

            <div className="p-4 bg-white rounded-lg border border-[#E5EBEE] font-mono text-xs space-y-2.5 overflow-x-auto text-[#10292D]">
              <div>
                <span className="font-sans font-medium text-[#535E5B] block mb-0.5">
                  {singleResult.verificationSource === 'onchain'
                    ? 'Hash Asli di Smart Contract'
                    : 'Hash Referensi Tersimpan (DB)'}
                </span>
                <span className="break-all">{singleResult.referenceHash}</span>
              </div>
              <div>
                <span className="font-sans font-medium text-[#535E5B] block mb-0.5">
                  Hash Data Basis Data Terkini
                </span>
                <HashDiffView
                  referenceHash={singleResult.referenceHash}
                  currentHash={singleResult.currentCalculatedHash}
                  isValid={singleResult.isValidFinal}
                />
              </div>

              {singleResult.signatureVerification && (
                <div className="pt-2.5 border-t border-[#E5EBEE] font-sans flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-[#10292D] inline-flex items-center gap-1.5">
                      <PenTool className="w-3.5 h-3.5" style={{ color: '#066C63' }} aria-hidden="true" />
                      <span>Tanda Tangan Pelapor (EIP-712)</span>
                    </span>
                    <p className="text-xs text-[#535E5B] mt-0.5">
                      {singleResult.signatureVerification.reason}
                    </p>
                  </div>
                  {singleResult.signatureVerification.status === 'valid' ? (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-green self-start">
                      EIP-712 Valid
                    </span>
                  ) : singleResult.signatureVerification.status === 'invalid' ? (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-red self-start">
                      EIP-712 Gagal
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-neutral self-start">
                      Belum Ditandatangani
                    </span>
                  )}
                </div>
              )}
            </div>

            {!singleResult.isValidFinal &&
              singleResult.forensic?.changedFields?.length > 0 && (
                <div className="p-4 bg-white rounded-lg border border-[#E5EBEE] space-y-2.5 text-[#10292D]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      Kolom yang Terdeteksi Berubah ({singleResult.forensic.changedFields.length})
                    </span>
                    <Link
                      to={`/audits/${singleResult.auditId}`}
                      className="text-xs font-semibold underline"
                      style={{ color: '#0F3238' }}
                    >
                      Buka Detail & Forensik Lengkap
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {singleResult.forensic.changedFields.map((diff) => (
                      <div
                        key={diff.field}
                        className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs"
                      >
                        <div className="p-2 rounded ta-diff-before break-words">
                          <span className="font-semibold block">{diff.label} (Asli)</span>
                          <span>{diff.before}</span>
                        </div>
                        <div className="p-2 rounded ta-diff-after break-words">
                          <span className="font-semibold block">{diff.label} (Saat Ini)</span>
                          <span>{diff.after}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}
      </section>

      <section className="ta-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5EBEE]">
          <div>
            <h2 className="font-head text-lg font-medium text-[#10292D] flex items-center gap-2">
              <Layers className="w-4 h-4" style={{ color: '#066C63' }} aria-hidden="true" />
              <span>Pemeriksaan Massal</span>
            </h2>
            <p className="text-sm text-[#535E5B] mt-0.5">
              Uji keutuhan SHA-256 dan tanda tangan EIP-712 seluruh catatan audit sekaligus.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunBatchVerification}
            disabled={batchLoading}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-lilac disabled:opacity-60 self-start sm:self-auto shrink-0"
          >
            <RefreshCw
              className={`w-4 h-4 ${batchLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{batchLoading ? 'Memeriksa Semua...' : 'Jalankan Audit Penuh'}</span>
          </button>
        </div>

        {batchError && (
          <div
            role="alert"
            className="p-4 rounded-xl ta-alert-danger text-sm font-medium"
          >
            {batchError}
          </div>
        )}

        {batchSummary && (
          <dl className="grid grid-cols-1 sm:grid-cols-3 ta-vault-panel rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-white/15 text-center overflow-hidden">
            <div className="p-5">
              <dt className="text-xs ta-vault-muted font-medium">Total Diperiksa</dt>
              <dd className="font-head text-3xl font-medium mt-1">
                {batchSummary.total}
              </dd>
            </div>
            <div className="p-5">
              <dt className="text-xs ta-vault-gold font-medium">Lolos Integritas</dt>
              <dd className="font-head text-3xl font-medium mt-1">
                {batchSummary.valid}
              </dd>
            </div>
            <div className={`p-5 ${batchSummary.tampered > 0 ? 'ta-kpi-danger-cell' : ''}`}>
              <dt className={`text-xs font-semibold ${batchSummary.tampered > 0 ? '' : 'ta-vault-muted'}`}>
                Terdeteksi Manipulasi
              </dt>
              <dd className="font-head text-3xl font-semibold mt-1">
                {batchSummary.tampered}
              </dd>
            </div>
          </dl>
        )}

        {batchResults.length === 0 && !batchLoading && !batchError && batchSummary && (
          <p className="text-sm text-[#535E5B] text-center py-4">
            Tidak ada rekaman audit untuk diperiksa.
          </p>
        )}

        {batchResults.length > 0 && (
          <ul className="divide-y divide-[#E5EBEE] text-sm">
            {batchResults.map((r) => (
              <li
                key={r.auditId}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="font-mono text-xs font-semibold text-[#535E5B] shrink-0 mt-0.5">
                    #{r.auditId}
                  </span>
                  <div className="min-w-0">
                    <Link
                      to={`/audits/${r.auditId}`}
                      className="text-[#10292D] font-medium break-words hover:underline"
                    >
                      {r.namaAktivitas}
                    </Link>
                    <div className="text-xs text-[#535E5B] font-mono break-all mt-0.5">
                      {r.sistemAset}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <span className="text-xs text-[#535E5B]">
                    {r.verificationSource === 'onchain' ? 'On-Chain' : 'DB Fallback'}
                  </span>
                  {r.signatureStatus === 'valid' && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold ta-badge-green">
                      EIP-712
                    </span>
                  )}
                  {r.signatureStatus === 'invalid' && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold ta-badge-red">
                      EIP-712 Gagal
                    </span>
                  )}
                  {r.isConsistent ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-green">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Valid</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold ta-badge-red">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        Manipulasi{r.changedFieldCount > 0 ? ` (${r.changedFieldCount} kolom)` : ''}
                      </span>
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
