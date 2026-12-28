import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWeb3 } from '../context/Web3Context';
import { ArrowLeft, Send, AlertCircle, CheckCircle2, Info, PenTool } from 'lucide-react';

export default function CreateAudit() {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const { account, recordAuditOnChain, signAuditTypedData } = useWeb3();

  const [formData, setFormData] = useState({
    kategori: 'Perubahan Sistem',
    namaAktivitas: '',
    sistemAset: '',
    tingkatRisiko: 'rendah',
    deskripsi: '',
    catatanTambahan: '',
  });
  const [includeEip712Signature, setIncludeEip712Signature] = useState(true);

  const [loading, setLoading] = useState(false);
  const [stepStatus, setStepStatus] = useState('');
  const [error, setError] = useState('');
  const [warningNotice, setWarningNotice] = useState(null);
  const [pendingDemoChoice, setPendingDemoChoice] = useState(null);
  const [simulatingDemo, setSimulatingDemo] = useState(false);

  useEffect(() => {
    if (!pendingDemoChoice) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        navigate(`/audits/${pendingDemoChoice.auditId}`);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [pendingDemoChoice, navigate]);

  if (user && user.role === 'auditor') {
    return <Navigate to="/audits" replace />;
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setWarningNotice(null);
    setPendingDemoChoice(null);
    setLoading(true);

    try {
      setStepStatus('Menyimpan rekaman ke basis data dan menghitung hash SHA-256...');
      const res = await fetch('/api/audits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal menyimpan ke basis data.');
      }

      const createdAudit = data.data;
      const dataHash = data.hashForBlockchain;
      const auditId = createdAudit.auditId;

      if (account) {
        let signatureWarning = '';

        if (includeEip712Signature) {
          setStepStatus('Membuka MetaMask untuk tanda tangan pelapor EIP-712 (gratis gas)...');
          try {
            const sigResult = await signAuditTypedData(createdAudit);
            setStepStatus('Menyimpan bukti tanda tangan kriptografis EIP-712...');
            const sigRes = await fetch(`/api/audits/${auditId}/signature`, {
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
            if (!sigRes.ok) {
              signatureWarning =
                'Tanda tangan EIP-712 dibuat, namun gagal disimpan ke server. Anda dapat menandatangani ulang di halaman detail.';
            }
          } catch (sigErr) {
            signatureWarning =
              'Tanda tangan EIP-712 dilewati atau dibatalkan (' +
              (sigErr?.shortMessage || sigErr?.message || 'dibatalkan pengguna') +
              '). Pencatatan hash on-chain tetap dilanjutkan.';
          }
        }

        setStepStatus('Membuka MetaMask untuk menandatangani transaksi ke Smart Contract...');
        try {
          const blockchainReceipt = await recordAuditOnChain(auditId, dataHash);

          setStepStatus('Memperbarui bukti Transaction Hash ke server...');
          const updateRes = await fetch(`/api/audits/${auditId}/blockchain`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              txHash: blockchainReceipt.txHash,
              blockNumber: blockchainReceipt.blockNumber,
              recorderWallet: blockchainReceipt.recorder,
            }),
          });
          if (!updateRes.ok) {
            throw new Error('Transaksi on-chain berhasil, namun pembaruan ke server gagal.');
          }

          if (signatureWarning) {
            setWarningNotice({
              auditId,
              text: `Hash berhasil dikunci di blockchain (Blok #${blockchainReceipt.blockNumber}). Catatan: ${signatureWarning}`,
            });
          } else {
            setStepStatus('Pencatatan dan tanda tangan EIP-712 berhasil. Mengalihkan ke detail...');
            setTimeout(() => {
              navigate(`/audits/${auditId}`);
            }, 800);
          }
        } catch (bcError) {
          setWarningNotice({
            auditId,
            text:
              (signatureWarning ? signatureWarning + ' ' : '') +
              (bcError?.shortMessage ||
                bcError?.message ||
                'Rekaman tersimpan di basis data, namun transaksi MetaMask dibatalkan atau gagal. Anda dapat mencatatkannya ulang dari halaman detail.'),
          });
        }
      } else {
        setPendingDemoChoice({ auditId, dataHash });
      }
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat menyimpan rekaman.');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateDemoRecord = async () => {
    if (!pendingDemoChoice) return;
    setSimulatingDemo(true);
    setError('');
    try {
      const { auditId } = pendingDemoChoice;
      const dummyTx =
        '0x' + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      const res = await fetch(`/api/audits/${auditId}/blockchain`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          txHash: dummyTx,
          blockNumber: 18920200 + auditId,
          recorderWallet: user?.walletAddress || '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
        }),
      });
      if (!res.ok) {
        throw new Error('Gagal menyimpan simulasi pencatatan ke server.');
      }
      navigate(`/audits/${auditId}`);
    } catch (err) {
      setError(err.message || 'Gagal menjalankan simulasi demo.');
    } finally {
      setSimulatingDemo(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-start gap-3 pb-5 border-b border-[#E5EBEE]">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Kembali ke halaman sebelumnya"
          className="inline-grid place-items-center min-w-[42px] min-h-[42px] rounded-lg ta-btn-outline shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <div>
          <h1 className="font-head text-3xl font-semibold text-[#1E2D34] tracking-[-0.025em]">
            Catat Aktivitas Baru
          </h1>
          <p className="text-sm text-[#586A73] mt-1">
            Dokumentasikan perubahan konfigurasi atau akses sistem untuk perlindungan audit trail.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 ta-alert-danger text-sm rounded-xl flex items-start gap-2.5 font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {warningNotice && (
        <div role="alert" className="p-5 ta-alert-warn rounded-2xl space-y-3">
          <div className="flex items-start gap-2.5 text-sm font-medium">
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{warningNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/audits/${warningNotice.auditId}`)}
            className="min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-primary"
          >
            Buka Halaman Detail #{warningNotice.auditId}
          </button>
        </div>
      )}

      {pendingDemoChoice && (
        <section
          role="region"
          aria-labelledby="demo-choice-heading"
          className="p-6 ta-vault-panel rounded-2xl space-y-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 ta-vault-gold shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 id="demo-choice-heading" className="font-head text-lg font-medium">
                Rekaman #{pendingDemoChoice.auditId} tersimpan di basis data lokal
              </h2>
              <p className="text-sm ta-vault-muted leading-relaxed">
                MetaMask belum terhubung. Pilih untuk mensimulasikan bukti transaksi demo (khusus pengujian lokal, bukan transaksi Ethereum asli) atau buka halaman detail tanpa pencatatan on-chain.
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleSimulateDemoRecord}
              disabled={simulatingDemo}
              className="min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-lilac disabled:opacity-60"
            >
              {simulatingDemo ? 'Menyimpan simulasi...' : 'Simulasikan Pencatatan Demo'}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/audits/${pendingDemoChoice.auditId}`)}
              disabled={simulatingDemo}
              className="min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-vault-ghost disabled:opacity-60"
            >
              Lihat Detail Tanpa On-Chain
            </button>
          </div>
        </section>
      )}

      <form
        onSubmit={handleSubmit}
        className="ta-card rounded-2xl p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="audit-kategori"
              className="block text-sm font-medium text-[#10292D] mb-1.5"
            >
              Kategori Aktivitas <span style={{ color: '#991B1B' }}>*</span>
            </label>
            <select
              id="audit-kategori"
              name="kategori"
              value={formData.kategori}
              onChange={handleChange}
              required
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-lg ta-input"
            >
              <option value="Perubahan Sistem">Perubahan Sistem</option>
              <option value="Akses Data">Akses Data Sensitif</option>
              <option value="Insiden Keamanan">Insiden Keamanan</option>
              <option value="Konfigurasi">Konfigurasi Jaringan / Server</option>
              <option value="Manajemen Pengguna">Manajemen Pengguna / Hak Akses</option>
              <option value="Pemeliharaan">Pemeliharaan Rutin</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="audit-risiko"
              className="block text-sm font-medium text-[#10292D] mb-1.5"
            >
              Tingkat Risiko <span style={{ color: '#991B1B' }}>*</span>
            </label>
            <select
              id="audit-risiko"
              name="tingkatRisiko"
              value={formData.tingkatRisiko}
              onChange={handleChange}
              required
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-lg ta-input"
            >
              <option value="rendah">Rendah (Low)</option>
              <option value="sedang">Sedang (Medium)</option>
              <option value="tinggi">Tinggi (High)</option>
              <option value="kritis">Kritis (Critical)</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="audit-nama"
            className="block text-sm font-medium text-[#10292D] mb-1.5"
          >
            Nama Aktivitas atau Peristiwa <span style={{ color: '#991B1B' }}>*</span>
          </label>
          <input
            id="audit-nama"
            type="text"
            name="namaAktivitas"
            value={formData.namaAktivitas}
            onChange={handleChange}
            required
            placeholder="Contoh: Pembaruan sertifikat SSL wildcard domain internal"
            className="w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-lg ta-input"
          />
        </div>

        <div>
          <label
            htmlFor="audit-aset"
            className="block text-sm font-medium text-[#10292D] mb-1.5"
          >
            Sistem atau Aset TI Target <span style={{ color: '#991B1B' }}>*</span>
          </label>
          <input
            id="audit-aset"
            type="text"
            name="sistemAset"
            value={formData.sistemAset}
            onChange={handleChange}
            required
            placeholder="Contoh: Nginx-LoadBalancer-Prod-01"
            className="w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-lg ta-input font-mono placeholder:font-sans"
          />
        </div>

        <div>
          <label
            htmlFor="audit-deskripsi"
            className="block text-sm font-medium text-[#10292D] mb-1.5"
          >
            Deskripsi Teknis Detail <span style={{ color: '#991B1B' }}>*</span>
          </label>
          <textarea
            id="audit-deskripsi"
            name="deskripsi"
            rows={4}
            value={formData.deskripsi}
            onChange={handleChange}
            required
            placeholder="Jelaskan tindakan yang dilakukan, parameter yang diubah, dan dampaknya terhadap operasional."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg ta-input"
          />
        </div>

        <div>
          <label
            htmlFor="audit-catatan"
            className="block text-sm font-medium text-[#10292D] mb-1.5"
          >
            Nomor Tiket atau Referensi SOP (opsional)
          </label>
          <input
            id="audit-catatan"
            type="text"
            name="catatanTambahan"
            value={formData.catatanTambahan}
            onChange={handleChange}
            placeholder="Contoh: RFC-2026-03"
            className="w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-lg ta-input"
          />
        </div>

        <div className="p-4 bg-[#F4F7F8] border border-[#E5EBEE] rounded-xl space-y-3">
          <div className="flex items-start gap-3">
            <input
              id="include-eip712"
              type="checkbox"
              checked={includeEip712Signature}
              onChange={(e) => setIncludeEip712Signature(e.target.checked)}
              disabled={!account}
              className="mt-1 h-4 w-4 rounded border-[#C5D1D6] accent-[#033B40]"
            />
            <label htmlFor="include-eip712" className="text-xs text-[#1E2D34] leading-relaxed">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <PenTool className="w-3.5 h-3.5" style={{ color: '#066C63' }} aria-hidden="true" />
                <span>Sertakan Tanda Tangan Pelapor EIP-712 (Non-Repudiation, Gratis Gas)</span>
              </span>
              <span className="block text-[#586A73] mt-0.5">
                {account
                  ? 'MetaMask akan menampilkan ringkasan isi laporan terstruktur untuk ditandatangani wallet Anda sebelum dikunci ke Smart Contract.'
                  : 'Hubungkan MetaMask terlebih dahulu di bilah navigasi atas untuk mengaktifkan tanda tangan kriptografis EIP-712.'}
              </span>
            </label>
          </div>
          <p className="text-xs text-[#586A73] leading-relaxed pt-2 border-t border-[#E5EBEE]">
            Saat disimpan, sistem membuat string kanonikal dari seluruh kolom di atas dan menghitung hash SHA-256. Hash ini dikunci ke Smart Contract Ethereum agar perubahan langsung pada basis data dapat terdeteksi.
          </p>
        </div>

        {loading && (
          <div
            role="status"
            className="p-4 ta-alert-info text-sm rounded-xl flex items-center gap-3"
          >
            <div
              className="animate-spin rounded-full h-4 w-4 border-2 border-[#E2E0D6] border-t-[#0F3238] shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">{stepStatus}</span>
          </div>
        )}

        <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={loading}
            className="min-h-[44px] px-5 text-sm font-semibold rounded-full ta-btn-outline disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading || Boolean(pendingDemoChoice)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-sm font-semibold rounded-full ta-btn-primary disabled:opacity-60"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Menyimpan...' : 'Simpan dan Catat'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
