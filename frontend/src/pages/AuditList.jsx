import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, AlertTriangle, CheckCircle2, Clock, Plus, RefreshCw, Info, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import RiskBadge from '../components/RiskBadge';

export default function AuditList() {
  const { user, token } = useAuth();
  const [audits, setAudits] = useState([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [kategori, setKategori] = useState('Semua');
  const [risiko, setRisiko] = useState('Semua');
  const [statusBlockchain, setStatusBlockchain] = useState('semua');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resetNotice, setResetNotice] = useState('');

  const fetchAudits = useCallback(async (searchTerm) => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      let url = `/api/audits?limit=50&kategori=${encodeURIComponent(kategori)}&risiko=${encodeURIComponent(risiko)}&statusBlockchain=${encodeURIComponent(statusBlockchain)}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Server mengembalikan respons gagal saat mengambil daftar audit.');
      }
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Gagal memuat daftar audit.');
      }
      setAudits(data.data);
    } catch (e) {
      setError(e.message || 'Tidak dapat menghubungi server backend.');
    } finally {
      setLoading(false);
    }
  }, [kategori, risiko, statusBlockchain, token]);

  useEffect(() => {
    fetchAudits(appliedSearch);
  }, [fetchAudits, appliedSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(search.trim());
  };

  const hasActiveFilter =
    Boolean(search.trim()) ||
    Boolean(appliedSearch) ||
    kategori !== 'Semua' ||
    risiko !== 'Semua' ||
    statusBlockchain !== 'semua';

  const activeFilterCount = [
    Boolean(appliedSearch || search.trim()),
    kategori !== 'Semua',
    risiko !== 'Semua',
    statusBlockchain !== 'semua',
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    if (!hasActiveFilter) return;
    setSearch('');
    setAppliedSearch('');
    setKategori('Semua');
    setRisiko('Semua');
    setStatusBlockchain('semua');
    setResetNotice('Semua filter dikembalikan ke default (menampilkan seluruh data).');
  };

  useEffect(() => {
    if (!resetNotice) return;
    const timer = setTimeout(() => setResetNotice(''), 2800);
    return () => clearTimeout(timer);
  }, [resetNotice]);

  return (
    <div className="space-y-6">
      {/* Crisp Axis-style Page Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-head text-3xl font-semibold text-[#1E2D34] tracking-[-0.025em]">
            Audit Log
          </h1>
          <p className="text-sm text-[#586A73] mt-1">
            Telusuri, saring, dan periksa integritas setiap catatan aktivitas TI
          </p>
        </div>
        {user?.role !== 'auditor' && (
          <Link
            to="/create"
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 text-sm font-semibold rounded-full ta-btn-primary self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Catat Log Baru</span>
          </Link>
        )}
      </div>

      {user?.role === 'staf_it' && (
        <div className="ta-alert-info px-4 py-3 rounded-xl flex items-start gap-2.5 text-sm">
          <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: '#033B40' }} aria-hidden="true" />
          <p>
            Mode Operator Terbatas: Anda hanya melihat catatan aktivitas audit milik Anda sendiri ({user?.email}).
          </p>
        </div>
      )}

      {/* Clean Axis-style Pill Filter & Compact Controls Row */}
      <section aria-label="Pencarian dan filter audit" className="flex flex-col lg:flex-row lg:items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="audit-search-input" className="sr-only">
              Cari aktivitas, aset sistem, atau deskripsi
            </label>
            <input
              id="audit-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter..."
              className="w-full min-h-[42px] pl-4 pr-10 py-2 text-sm rounded-full ta-search-pill"
            />
            <button
              type="submit"
              aria-label="Jalankan pencarian"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full inline-grid place-items-center text-[#586A73] hover:text-[#033B40]"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="filter-kategori" className="sr-only">
            Filter Kategori
          </label>
          <select
            id="filter-kategori"
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-full ta-input"
          >
            <option value="Semua">Semua Kategori</option>
            <option value="Konfigurasi">Konfigurasi</option>
            <option value="Akses Data">Akses Data</option>
            <option value="Insiden Keamanan">Insiden Keamanan</option>
            <option value="Perubahan Sistem">Perubahan Sistem</option>
            <option value="Manajemen Pengguna">Manajemen Pengguna</option>
            <option value="Pemeliharaan">Pemeliharaan</option>
          </select>

          <label htmlFor="filter-risiko" className="sr-only">
            Filter Tingkat Risiko
          </label>
          <select
            id="filter-risiko"
            value={risiko}
            onChange={(e) => setRisiko(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-full ta-input"
          >
            <option value="Semua">Semua Risiko</option>
            <option value="rendah">Risiko: Rendah</option>
            <option value="sedang">Risiko: Sedang</option>
            <option value="tinggi">Risiko: Tinggi</option>
            <option value="kritis">Risiko: Kritis</option>
          </select>

          <label htmlFor="filter-status" className="sr-only">
            Filter Status Blockchain
          </label>
          <select
            id="filter-status"
            value={statusBlockchain}
            onChange={(e) => setStatusBlockchain(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-full ta-input"
          >
            <option value="semua">Semua Status</option>
            <option value="tercatat">Tercatat On-Chain</option>
            <option value="tertunda">Tertunda</option>
          </select>

          <button
            type="button"
            onClick={handleResetFilters}
            disabled={!hasActiveFilter}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 text-xs font-semibold rounded-full transition-colors ${
              hasActiveFilter
                ? 'ta-btn-lilac'
                : 'ta-btn-outline opacity-45'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Reset Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>
        </div>
      </section>

      {/* Baris Info Status Filter & Umpan Balik Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#586A73]">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            Menampilkan <strong className="text-[#1E2D34]">{audits.length}</strong> catatan
            {activeFilterCount > 0 ? ' (tersaring)' : ' (semua data)'}
          </span>
          {kategori !== 'Semua' && (
            <span className="px-2 py-0.5 rounded-md ta-badge-neutral font-medium">
              Kategori: {kategori}
            </span>
          )}
          {risiko !== 'Semua' && (
            <span className="px-2 py-0.5 rounded-md ta-badge-neutral font-medium capitalize">
              Risiko: {risiko}
            </span>
          )}
          {statusBlockchain !== 'semua' && (
            <span className="px-2 py-0.5 rounded-md ta-badge-neutral font-medium">
              Status: {statusBlockchain === 'tercatat' ? 'On-Chain' : 'Tertunda'}
            </span>
          )}
          {appliedSearch && (
            <span className="px-2 py-0.5 rounded-md ta-badge-neutral font-medium">
              Kata kunci: &ldquo;{appliedSearch}&rdquo;
            </span>
          )}
        </div>
        {resetNotice && (
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md ta-badge-green font-semibold"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{resetNotice}</span>
          </span>
        )}
      </div>

      {/* Clean Pure-White Horizontal-Rule Table (Axis Security Console Layout) */}
      <section>
        {loading ? (
          <div role="status" className="py-16 flex flex-col items-center gap-3 text-[#586A73]">
            <div
              className="animate-spin rounded-full h-7 w-7 border-2 border-[#E5EBEE] border-t-[#033B40]"
              aria-hidden="true"
            />
            <span className="text-sm font-medium">Memuat daftar rekaman audit...</span>
          </div>
        ) : error ? (
          <div role="alert" className="p-8 rounded-xl ta-alert-danger text-center space-y-4">
            <p className="text-sm font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => fetchAudits(appliedSearch)}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-danger"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : audits.length === 0 ? (
          <div className="py-14 border-t border-[#E5EBEE] text-center space-y-3">
            <p className="text-sm font-medium text-[#1E2D34]">
              {hasActiveFilter
                ? 'Tidak ada rekaman audit yang cocok dengan filter saat ini.'
                : 'Belum ada rekaman audit yang tersimpan.'}
            </p>
            <p className="text-xs text-[#586A73]">
              {hasActiveFilter
                ? 'Ubah kata kunci pencarian atau reset filter untuk melihat seluruh data.'
                : 'Mulai dengan mencatat aktivitas operasional TI pertama Anda.'}
            </p>
            <div className="pt-2">
              {hasActiveFilter ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-lilac"
                >
                  Reset Filter
                </button>
              ) : (
                user?.role !== 'auditor' && (
                  <Link
                    to="/create"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-primary"
                  >
                    Catat Log Pertama
                  </Link>
                )
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Mobile List */}
            <ul className="divide-y divide-[#E5EBEE] border-t border-[#E5EBEE] md:hidden">
              {audits.map((item) => (
                <li key={item.auditId} className="py-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#586A73]">
                        <span className="font-mono font-semibold text-[#1E2D34]">#{item.auditId}</span>
                        <span>{item.kategori}</span>
                      </div>
                      <h2 className="text-sm font-medium text-[#1E2D34] mt-1 leading-snug">
                        {item.namaAktivitas}
                      </h2>
                      <p className="font-mono text-xs text-[#586A73] mt-0.5 break-all">
                        {item.sistemAset}
                      </p>
                    </div>
                    <RiskBadge risk={item.tingkatRisiko} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#586A73] gap-2">
                    <span>{item.pencatat?.nama || '-'}</span>
                    <span>
                      {new Date(item.tanggalAktivitas).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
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
                    <Link
                      to={`/audits/${item.auditId}`}
                      className="inline-flex items-center min-h-[40px] px-3.5 text-xs font-semibold rounded-lg ta-link-action"
                    >
                      Periksa
                    </Link>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop Clean Horizontal-Rule Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="ta-table-head text-xs font-medium">
                    <th scope="col" className="py-3.5 pr-4 pl-2">Waktu</th>
                    <th scope="col" className="py-3.5 px-4">Aktivitas &amp; Kategori</th>
                    <th scope="col" className="py-3.5 px-4">Target Aset</th>
                    <th scope="col" className="py-3.5 px-4">Pelapor</th>
                    <th scope="col" className="py-3.5 px-4">Risiko</th>
                    <th scope="col" className="py-3.5 px-4">Integritas</th>
                    <th scope="col" className="py-3.5 pl-4 pr-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EBEE] text-sm">
                  {audits.map((item) => (
                    <tr key={item.auditId} className="hover:bg-[#F7FAFB] transition-colors">
                      <td className="py-4 pr-4 pl-2 text-xs text-[#586A73] whitespace-nowrap font-mono">
                        <div>
                          {new Date(item.tanggalAktivitas).toLocaleString('id-ID', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </div>
                        <div className="text-[11px] text-[#7D8F97] mt-0.5">#{item.auditId}</div>
                      </td>
                      <td className="py-4 px-4 min-w-0 max-w-xs">
                        <div className="font-medium text-[#1E2D34] truncate">
                          {item.namaAktivitas}
                        </div>
                        <div className="text-xs text-[#586A73] mt-0.5">{item.kategori}</div>
                      </td>
                      <td className="py-4 px-4 text-xs text-[#364952] font-mono whitespace-nowrap">
                        {item.sistemAset}
                      </td>
                      <td className="py-4 px-4 text-xs text-[#364952] whitespace-nowrap">
                        <div className="font-medium text-[#1E2D34]">{item.pencatat?.nama || '-'}</div>
                        <div className="text-[11px] text-[#586A73]">{item.pencatat?.email || ''}</div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <RiskBadge risk={item.tingkatRisiko} />
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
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
                      <td className="py-4 pl-4 pr-2 text-right whitespace-nowrap">
                        <Link
                          to={`/audits/${item.auditId}`}
                          className="inline-flex items-center min-h-[38px] px-3.5 text-xs font-semibold rounded-lg ta-link-action"
                        >
                          Periksa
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
    </div>
  );
}
