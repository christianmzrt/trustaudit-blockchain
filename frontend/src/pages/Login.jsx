import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VaultMark } from '../components/Navbar';
import { Lock, Mail, AlertCircle } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { name: 'Christian', role: 'Admin', email: 'admin@trustaudit.id', pass: 'admin123' },
  { name: 'Cahya', role: 'Auditor', email: 'auditor@trustaudit.id', pass: 'auditor123' },
  { name: 'Bintang', role: 'Staf IT', email: 'staf@trustaudit.id', pass: 'staf123' },
];

function getRoleLabel(role) {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'auditor':
      return 'Auditor';
    default:
      return 'Staf IT';
  }
}

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [welcomeUser, setWelcomeUser] = useState(null);

  const isLoggingInRef = useRef(false);

  // Alihkan otomatis hanya jika pengguna sudah memiliki sesi aktif sebelum membuka /login
  useEffect(() => {
    if (user && !isLoggingInRef.current && !welcomeUser) {
      navigate('/', { replace: true });
    }
  }, [user, welcomeUser, navigate]);

  // Jalankan transisi layar sambutan setelah login berhasil
  useEffect(() => {
    if (!welcomeUser) return;
    const timer = setTimeout(() => {
      navigate('/', { replace: true });
    }, 1600);
    return () => clearTimeout(timer);
  }, [welcomeUser, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    isLoggingInRef.current = true;

    try {
      const res = await login(email, password);
      if (res && res.success) {
        setWelcomeUser(res.user);
      } else {
        isLoggingInRef.current = false;
        setError(res?.message || 'Email atau kata sandi tidak cocok.');
      }
    } catch (err) {
      isLoggingInRef.current = false;
      setError(err?.message || 'Terjadi kesalahan saat menghubungi server.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (presetEmail, presetPass) => {
    setEmail(presetEmail);
    setPassword(presetPass);
    setError('');
  };

  if (welcomeUser) {
    const roleLabel = getRoleLabel(welcomeUser.role);
    return (
      <div className="min-h-screen bg-white text-[#1E2D34] flex flex-col">
        <main
          role="status"
          aria-live="polite"
          className="flex-1 flex flex-col items-center justify-center px-6 py-12"
        >
          <div className="ta-welcome-enter flex flex-col items-center text-center max-w-sm w-full space-y-5">
            <div className="p-2.5 rounded-2xl bg-[#F4F7F8] border border-[#E5EBEE]">
              <VaultMark size={64} />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wide uppercase text-[#066C63]">
                TrustAudit
              </p>
              <h1 className="font-head text-2xl sm:text-3xl font-semibold text-[#033B40] tracking-[-0.025em]">
                Selamat Datang, {roleLabel}
              </h1>
              <p className="text-sm font-medium text-[#586A73] pt-0.5">
                {welcomeUser.nama}
              </p>
            </div>

            <div className="w-48 pt-2">
              <div className="w-full h-1.5 bg-[#E5EBEE] rounded-full overflow-hidden">
                <div className="h-full w-full rounded-full ta-welcome-progress" />
              </div>
            </div>
          </div>
        </main>
        <div className="h-1.5 w-full ta-mint-strip shrink-0" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7F8] text-[#1E2D34] flex flex-col">
      <main
        id="main-content"
        className="flex-1 flex flex-col items-center justify-center px-4 py-12"
      >
        <div className="w-full max-w-[400px] space-y-6">
          {/* Minimal Brand Header */}
          <div className="flex flex-col items-center text-center gap-2.5">
            <VaultMark size={48} />
            <div>
              <h1 className="font-head text-2xl font-semibold text-[#033B40] tracking-[-0.025em]">
                TrustAudit
              </h1>
              <p className="text-xs text-[#586A73] mt-0.5">
                Audit Trail Berbasis Blockchain
              </p>
            </div>
          </div>

          {/* Minimal Login Card */}
          <section
            aria-labelledby="login-heading"
            className="ta-card rounded-2xl p-7 sm:p-8 shadow-ta-card space-y-5"
          >
            <h2
              id="login-heading"
              className="font-head text-lg font-semibold text-[#1E2D34] tracking-[-0.02em]"
            >
              Masuk
            </h2>

            {error && (
              <div
                role="alert"
                className="p-3 ta-alert-danger text-xs rounded-xl flex items-start gap-2 font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-[#364952] mb-1.5"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#586A73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@trustaudit.id"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm rounded-xl ta-input"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[#364952] mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[#586A73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm rounded-xl ta-input"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] mt-1 px-6 text-sm font-semibold rounded-xl ta-btn-primary disabled:opacity-60"
              >
                {loading ? 'Memproses...' : 'Masuk'}
              </button>
            </form>

            {/* Compact Demo Quick-Fill */}
            <div className="pt-5 border-t border-[#E5EBEE] space-y-2.5">
              <p className="text-[11px] font-medium text-[#586A73] text-center">
                Akses Demo
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const selected = email === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => quickLogin(acc.email, acc.pass)}
                      className={`min-h-[44px] px-2 py-1.5 rounded-xl text-center leading-tight transition-colors ${
                        selected ? 'ta-btn-lilac' : 'ta-btn-outline'
                      }`}
                    >
                      <span className="block text-xs font-semibold truncate">{acc.name}</span>
                      <span className="block text-[10px] opacity-80">{acc.role}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>

      <div className="h-1.5 w-full ta-mint-strip shrink-0" aria-hidden="true" />
    </div>
  );
}
