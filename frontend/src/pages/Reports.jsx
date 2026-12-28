import React, { useState, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { Printer, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { VaultMark } from '../components/Navbar';
import RiskBadge from '../components/RiskBadge';

export default function Reports() {
  const { user, token } = useAuth();
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReportData = useCallback(async () => {
    if (!token || user?.role === 'staf_it') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/audits?limit=100', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Server gagal mengembalikan data laporan.');
      }
      const d = await res.json();
      if (!d.success) {
        throw new Error(d.message || 'Gagal memuat data laporan.');
      }
      setAudits(d.data);
    } catch (err) {
      setError(err.message || 'Tidak dapat menghubungi server backend.');
    } finally {
      setLoading(false);
    }
  }, [token, user?.role]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  if (user && user.role === 'staf_it') {
    return <Navigate to="/audits" replace />;
  }

  const handlePrint = () => {
    window.print();
  };

  const totalCount = audits.length;
  const tamperedCount = audits.filter((a) => a.integrityValid === false).length;
  const verifiedOnChainCount = audits.filter(
    (a) => a.integrityValid !== false && a.blockchain?.tercatat
  ).length;
  const pendingCount = totalCount - tamperedCount - verifiedOnChainCount;

  const renderIntegrityStatus = (entry) => {
    if (entry.integrityValid === false) {
      return (
        <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ta-badge-red whitespace-nowrap">
          Tidak Valid
        </span>
      );
    }
    if (entry.blockchain?.tercatat) {
      return (
        <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ta-badge-green whitespace-nowrap">
          On-Chain
        </span>
      );
    }
    return (
      <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ta-badge-yellow whitespace-nowrap">
        Tertunda
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5EBEE] print:hidden">
        <div>
          <h1 className="font-head text-3xl font-semibold text-[#1E2D34] tracking-[-0.025em]">
            Laporan Rekapitulasi
          </h1>
          <p className="text-sm text-[#586A73] mt-1">
            Ringkasan siap cetak untuk dokumentasi pengujian dan peninjauan akademik.
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          disabled={loading || Boolean(error)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-primary disabled:opacity-50 self-start sm:self-auto shrink-0"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>Cetak atau Ekspor PDF</span>
        </button>
      </div>

      <article className="ta-card rounded-2xl p-6 sm:p-10 print:border-none print:rounded-none print:p-0 space-y-6">
        <div className="border-b-2 border-[#033B40] pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <VaultMark size={30} />
              <h2 className="font-head text-xl font-semibold tracking-tight text-[#10292D]">
                TrustAudit
              </h2>
            </div>
            <p className="text-xs font-medium text-[#10292D] mt-2">
              Rekapitulasi Log Audit Trail Berbasis Blockchain
            </p>
            <p className="text-xs text-[#535E5B] mt-0.5">
              Referensi Kerangka Kerja: ISO/IEC 27001 dan COBIT 2019 (Prototipe Akademik)
            </p>
          </div>
          <div className="sm:text-right text-xs space-y-0.5">
            <div className="font-semibold text-[#10292D]">DOKUMEN REKAPITULASI AUDIT</div>
            <div className="text-[#535E5B]">
              Tanggal Terbit: {new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}
            </div>
            <div className="text-[#535E5B]">
              Pencetak: {user?.nama || '[Nama Auditor - Placeholder]'}
            </div>
          </div>
        </div>

        <section className="space-y-3 text-sm">
          <h3 className="font-head text-base font-medium text-[#10292D]">
            Ringkasan Integritas
          </h3>
          <p className="text-xs text-[#535E5B] leading-relaxed">
            Setiap entri di bawah diperiksa menggunakan hash SHA-256 terhadap hash referensi yang tersimpan. Status menunjukkan kondisi aktual pada saat laporan ini dimuat dari server. Data ini merupakan prototipe pengujian akademik, bukan sertifikasi kepatuhan produksi.
          </p>
          <dl className="grid grid-cols-2 sm:grid-cols-4 border border-[#E5EBEE] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E5EBEE] bg-[#F4F7F8] text-center overflow-hidden">
            <div className="p-3.5">
              <dt className="text-xs text-[#535E5B] font-medium">Total Entri</dt>
              <dd className="font-head text-2xl font-semibold text-[#10292D] mt-0.5">{totalCount}</dd>
            </div>
            <div className="p-3.5">
              <dt className="text-xs font-semibold ta-kpi-ok">On-Chain Valid</dt>
              <dd className="font-head text-2xl font-semibold ta-kpi-ok mt-0.5">
                {verifiedOnChainCount}
              </dd>
            </div>
            <div className="p-3.5">
              <dt className="text-xs font-semibold ta-kpi-warn">Tertunda</dt>
              <dd className="font-head text-2xl font-semibold ta-kpi-warn mt-0.5">
                {pendingCount}
              </dd>
            </div>
            <div className={`p-3.5 ${tamperedCount > 0 ? 'ta-kpi-danger-cell' : ''}`}>
              <dt className={`text-xs font-semibold ${tamperedCount > 0 ? '' : 'text-[#535E5B]'}`}>
                Anomali
              </dt>
              <dd className="font-head text-2xl font-semibold mt-0.5">
                {tamperedCount}
              </dd>
            </div>
          </dl>
        </section>

        {loading ? (
          <div role="status" className="py-12 flex flex-col items-center gap-3 text-[#535E5B]">
            <div
              className="animate-spin rounded-full h-7 w-7 border-2 border-[#E5EBEE] border-t-[#0F3238]"
              aria-hidden="true"
            />
            <span className="text-sm font-medium">Memuat data laporan audit...</span>
          </div>
        ) : error ? (
          <div role="alert" className="py-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#991B1B]">{error}</p>
            <button
              type="button"
              onClick={fetchReportData}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-danger print:hidden"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Muat Ulang</span>
            </button>
          </div>
        ) : audits.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#535E5B]">
            Belum ada rekaman audit yang dapat ditampilkan dalam laporan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-[#E5EBEE] text-[#10292D] font-semibold">
                  <th scope="col" className="py-2.5 px-2">ID</th>
                  <th scope="col" className="py-2.5 px-2">Waktu</th>
                  <th scope="col" className="py-2.5 px-2">Aktivitas dan Aset</th>
                  <th scope="col" className="py-2.5 px-2">Risiko</th>
                  <th scope="col" className="py-2.5 px-2">Hash SHA-256</th>
                  <th scope="col" className="py-2.5 px-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EBEE]">
                {audits.map((a) => (
                  <tr key={a.auditId} className="align-top">
                    <td className="py-3 px-2 font-mono font-semibold text-[#10292D] whitespace-nowrap">
                      #{a.auditId}
                    </td>
                    <td className="py-3 px-2 text-[#535E5B] whitespace-nowrap">
                      {new Date(a.tanggalAktivitas).toLocaleDateString('id-ID', {
                        dateStyle: 'short',
                      })}
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-medium text-[#10292D]">{a.namaAktivitas}</div>
                      <div className="text-[11px] text-[#535E5B] font-mono break-all">
                        {a.sistemAset}
                      </div>
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <RiskBadge risk={a.tingkatRisiko} />
                    </td>
                    <td className="py-3 px-2 font-mono text-[11px] text-[#535E5B] break-all max-w-[200px]">
                      {a.dataHash}
                    </td>
                    <td className="py-3 px-2 text-center whitespace-nowrap">
                      {renderIntegrityStatus(a)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs text-center border-t border-[#E5EBEE]">
          <div>
            <p className="text-[#535E5B] mb-14">Disiapkan oleh (Auditor):</p>
            <p className="font-semibold text-[#10292D] underline">
              {user?.nama || '[Nama Auditor - Placeholder]'}
            </p>
            <p className="text-[11px] text-[#535E5B] mt-0.5">Pemeriksa Sistem (Prototipe)</p>
          </div>
          <div>
            <p className="text-[#535E5B] mb-14">Disetujui oleh (Penyetuju Tata Kelola TI):</p>
            <p className="font-semibold text-[#10292D] underline">
              [Nama Penyetuju - Placeholder]
            </p>
            <p className="text-[11px] text-[#535E5B] mt-0.5">Diisi saat pengesahan resmi</p>
          </div>
        </div>
      </article>
    </div>
  );
}
