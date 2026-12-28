import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, AlertTriangle, Plus, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import RiskBadge from '../components/RiskBadge';

export default function Dashboard() {
  const { user, token } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentAudits, setRecentAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    const authHeaders = { Authorization: `Bearer ${token}` };
    try {
      const [statsRes, recentRes] = await Promise.all([
        fetch('/api/audits/stats', { headers: authHeaders }),
        fetch('/api/audits?limit=5', { headers: authHeaders }),
      ]);
      if (!statsRes.ok || !recentRes.ok) {
        throw new Error('Server mengembalikan respons gagal saat memuat ringkasan audit.');
      }
      const [statsData, recentData] = await Promise.all([statsRes.json(), recentRes.json()]);
      if (!statsData.success || !recentData.success) {
        throw new Error(statsData.message || recentData.message || 'Gagal memuat data dasbor.');
      }
      setStats(statsData.data);
      setRecentAudits(recentData.data);
    } catch (e) {
      setError(e.message || 'Tidak dapat menghubungi server backend. Pastikan server port 5000 berjalan.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (loading) {
    return (
      <div
        role="status"
        className="flex flex-col items-center justify-center gap-3 py-20 text-[#535E5B]"
      >
        <div
          className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E0D6] border-t-[#0F3238]"
          aria-hidden="true"
        />
        <p className="text-sm font-medium">Memuat ringkasan audit trail...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="ta-alert-danger rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h1 className="font-head text-lg font-medium">Gagal Memuat Dasbor</h1>
            <p className="text-sm mt-1">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchDashboardData}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-danger"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  const totalCount = stats?.total || 0;
  const tamperedCount = stats?.tamperedCount || 0;
  const pendingCount = stats?.pendingCount || 0;
  const onChainCount = Math.max(0, stats?.onChainCount ?? totalCount - pendingCount);
  const validOnChainCount = Math.max(0, totalCount - pendingCount - tamperedCount);
  const onChainPct = stats?.onChainPercentage || 0;

  const pctOf = (n) => (totalCount > 0 ? Math.max(0, (n / totalCount) * 100) : 0);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5EBEE]">
        <div>
          <h1 className="font-head text-3xl font-semibold text-[#1E2D34] tracking-[-0.025em]">
            Dasbor Ringkasan
          </h1>
          <p className="text-sm text-[#586A73] mt-1">
            {user?.role === 'staf_it'
              ? `Menampilkan catatan aktivitas yang dilaporkan oleh ${user?.email}`
              : 'Status integritas log operasional dan pencatatan Smart Contract saat ini'}
          </p>
        </div>
        {user?.role !== 'auditor' && (
          <Link
            to="/create"
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 text-sm font-semibold rounded-full ta-btn-primary self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Catat Aktivitas Baru</span>
          </Link>
        )}
      </div>

      {/* Top Asymmetric 7/5 Focal Band */}
      <section aria-label="Status integritas sistem" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          className={`lg:col-span-7 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6 ${
            tamperedCount > 0 ? 'ta-alert-danger' : 'ta-card'
          }`}
        >
          {tamperedCount > 0 ? (
            <>
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="font-head text-2xl font-medium tracking-[-0.02em]">
                    {tamperedCount} rekaman terdeteksi berubah
                  </h2>
                  <p className="text-sm mt-1.5 leading-relaxed">
                    Hash SHA-256 data saat ini di basis data tidak cocok dengan hash referensi yang tercatat. Segera periksa detail perbedaan hash.
                  </p>
                </div>
              </div>
              {user?.role !== 'staf_it' && (
                <div>
                  <Link
                    to="/verify"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-danger"
                  >
                    Periksa Integritas Sekarang
                  </Link>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#535E5B]">
                  Persentase rekaman terkunci di blockchain
                </p>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="font-head text-5xl font-medium text-[#10292D] tracking-[-0.04em] leading-none">
                    {onChainPct}%
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md ta-badge-green text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tidak ada anomali terdeteksi</span>
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div
                  className="flex gap-[3px] h-3.5 w-full"
                  role="img"
                  aria-label={`Komposisi rekaman: ${validOnChainCount} tercatat on-chain, ${pendingCount} tertunda, ${tamperedCount} anomali`}
                >
                  {totalCount === 0 ? (
                    <span className="block h-full w-full rounded-sm bg-[#ECEAE0]" />
                  ) : (
                    <>
                      {onChainCount > 0 && (
                        <span
                          className="block h-full rounded-sm ta-bar-teal min-w-[6px]"
                          style={{ width: `${pctOf(onChainCount)}%` }}
                          title={`On-Chain: ${onChainCount}`}
                        />
                      )}
                      {pendingCount > 0 && (
                        <span
                          className="block h-full rounded-sm ta-bar-yellow min-w-[6px]"
                          style={{ width: `${pctOf(pendingCount)}%` }}
                          title={`Tertunda: ${pendingCount}`}
                        />
                      )}
                      {tamperedCount > 0 && (
                        <span
                          className="block h-full rounded-sm ta-bar-red min-w-[6px]"
                          style={{ width: `${pctOf(tamperedCount)}%` }}
                          title={`Manipulasi: ${tamperedCount}`}
                        />
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#535E5B]">
                  <span className="inline-flex items-center gap-2">
                    <i className="w-2.5 h-2.5 rounded-[3px] ta-bar-teal" aria-hidden="true" />
                    <span>Tercatat On-Chain: <strong className="text-[#10292D] font-semibold">{onChainCount}</strong></span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <i className="w-2.5 h-2.5 rounded-[3px] ta-bar-yellow" aria-hidden="true" />
                    <span>Tertunda: <strong className="text-[#10292D] font-semibold">{pendingCount}</strong></span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <i className="w-2.5 h-2.5 rounded-[3px] ta-bar-red" aria-hidden="true" />
                    <span>Anomali: <strong className="text-[#10292D] font-semibold">{tamperedCount}</strong></span>
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Deep-Teal Vault Summary Block */}
        <dl className="lg:col-span-5 ta-vault-panel rounded-2xl p-6 sm:p-7 flex flex-col justify-between divide-y divide-white/15">
          <div className="pb-4 flex items-baseline justify-between gap-4">
            <dt className="text-sm ta-vault-muted font-medium">Total Rekaman</dt>
            <dd className="font-head text-3xl font-medium tracking-[-0.03em]">
              {totalCount}
            </dd>
          </div>
          <div className="py-4 flex items-baseline justify-between gap-4">
            <dt className="text-sm ta-vault-muted font-medium">Aktivitas Hari Ini</dt>
            <dd className="font-head text-3xl font-medium tracking-[-0.03em]">
              {stats?.entriesToday || 0}
            </dd>
          </div>
          <div className="pt-4 flex items-baseline justify-between gap-4">
            <dt className="text-sm ta-vault-muted font-medium">Tertunda On-Chain</dt>
            <dd
              className={`font-head text-3xl font-medium tracking-[-0.03em] ${
                pendingCount > 0 ? 'ta-vault-gold' : ''
              }`}
            >
              {pendingCount}
            </dd>
          </div>
        </dl>
      </section>

      {/* Main Content Band */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 ta-card rounded-2xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#E5EBEE] flex items-center justify-between gap-3">
            <h2 className="font-head text-lg font-semibold text-[#1E2D34]">Aktivitas Audit Terbaru</h2>
            <Link
              to="/audits"
              className="inline-flex items-center min-h-[38px] px-4 text-xs font-semibold rounded-full ta-btn-lilac shrink-0"
            >
              Lihat Semua
            </Link>
          </div>

          {recentAudits.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-[#535E5B]">
                Belum ada catatan aktivitas audit yang tersimpan.
              </p>
              {user?.role !== 'auditor' && (
                <Link
                  to="/create"
                  className="inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-primary"
                >
                  Catat Aktivitas Pertama
                </Link>
              )}
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[#E2E0D6] md:hidden">
                {recentAudits.map((item) => (
                  <li key={item.auditId} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-medium text-[#535E5B]">
                          #{item.auditId}
                        </span>
                        <h3 className="text-sm font-medium text-[#10292D] leading-snug mt-0.5">
                          {item.namaAktivitas}
                        </h3>
                        <p className="font-mono text-xs text-[#535E5B] mt-0.5 break-all">
                          {item.sistemAset}
                        </p>
                      </div>
                      <RiskBadge risk={item.tingkatRisiko} />
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      {item.integrityValid === false ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md ta-badge-red text-xs font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Manipulasi</span>
                        </span>
                      ) : item.blockchain?.tercatat ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md ta-badge-green text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>On-Chain</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md ta-badge-yellow text-xs font-semibold">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Tertunda</span>
                        </span>
                      )}
                      <Link
                        to={`/audits/${item.auditId}`}
                        className="inline-flex items-center min-h-[44px] px-3.5 text-xs font-semibold rounded-lg ta-link-action"
                      >
                        Lihat Detail
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="ta-table-head text-xs font-semibold">
                      <th scope="col" className="py-3 px-5">ID</th>
                      <th scope="col" className="py-3 px-5">Aktivitas &amp; Aset</th>
                      <th scope="col" className="py-3 px-5">Risiko</th>
                      <th scope="col" className="py-3 px-5">Status</th>
                      <th scope="col" className="py-3 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                <tbody className="divide-y divide-[#E5EBEE] text-sm">
                    {recentAudits.map((item) => (
                      <tr key={item.auditId} className="hover:bg-[#F7FAFB] transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#535E5B] whitespace-nowrap">
                          #{item.auditId}
                        </td>
                        <td className="py-3.5 px-5 min-w-0">
                          <div className="font-medium text-[#10292D]">{item.namaAktivitas}</div>
                          <div className="text-xs text-[#535E5B] font-mono mt-0.5">
                            {item.sistemAset}
                          </div>
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <RiskBadge risk={item.tingkatRisiko} />
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          {item.integrityValid === false ? (
                            <span className="inline-flex items-center gap-1.5 ta-badge-red px-2.5 py-0.5 rounded-md text-xs font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Manipulasi</span>
                            </span>
                          ) : item.blockchain?.tercatat ? (
                            <span className="inline-flex items-center gap-1.5 ta-badge-green px-2.5 py-0.5 rounded-md text-xs font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>On-Chain</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 ta-badge-yellow px-2.5 py-0.5 rounded-md text-xs font-semibold">
                              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Tertunda</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <Link
                            to={`/audits/${item.auditId}`}
                            className="inline-flex items-center min-h-[44px] px-3.5 text-xs font-semibold rounded-lg ta-link-action"
                          >
                            Detail
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-5">
          <section className="ta-card rounded-2xl p-5 sm:p-6">
            <h2 className="font-head text-lg font-medium text-[#10292D] mb-4">
              Sebaran Tingkat Risiko
            </h2>
            <div className="space-y-4">
              {[
                { label: 'Rendah', key: 'rendah', barClass: 'ta-bar-green' },
                { label: 'Sedang', key: 'sedang', barClass: 'ta-bar-yellow' },
                { label: 'Tinggi', key: 'tinggi', barClass: 'ta-bar-orange' },
                { label: 'Kritis', key: 'kritis', barClass: 'ta-bar-red' },
              ].map((item) => {
                const count = stats?.riskCounts?.[item.key] || 0;
                const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                return (
                  <div key={item.key}>
                    <div className="flex justify-between text-xs font-medium mb-1.5">
                      <span className="text-[#10292D]">{item.label}</span>
                      <span className="text-[#535E5B]">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#EEF2F4] rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${item.barClass} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="ta-card rounded-2xl p-5 sm:p-6">
            <h2 className="font-head text-lg font-medium text-[#10292D] mb-3">
              Jumlah per Kategori
            </h2>
            {stats?.categoryCounts && Object.keys(stats.categoryCounts).length > 0 ? (
              <dl className="divide-y divide-[#E5EBEE] text-sm">
                {Object.entries(stats.categoryCounts).map(([cat, count]) => (
                  <div key={cat} className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[#535E5B] truncate">{cat}</dt>
                    <dd className="font-semibold text-[#10292D] whitespace-nowrap">{count} entri</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-xs text-[#535E5B]">Belum ada kategori yang tercatat.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
