import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Web3Provider } from './context/Web3Context';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AuditList from './pages/AuditList';
import CreateAudit from './pages/CreateAudit';
import AuditDetail from './pages/AuditDetail';
import VerifyAudit from './pages/VerifyAudit';
import Reports from './pages/Reports';

function ProtectedLayout({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        role="status"
        className="min-h-screen flex flex-col items-center justify-center gap-3 bg-ta-bg text-ta-muted"
      >
        <div
          className="animate-spin rounded-full h-8 w-8 border-2 border-ta-border border-t-ta-accent"
          aria-hidden="true"
        />
        <span className="text-sm font-medium">Memuat sesi pengguna...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>
      <Navbar>{children}</Navbar>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Web3Provider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedLayout>
                  <Dashboard />
                </ProtectedLayout>
              }
            />
            <Route
              path="/audits"
              element={
                <ProtectedLayout>
                  <AuditList />
                </ProtectedLayout>
              }
            />
            <Route
              path="/audits/:id"
              element={
                <ProtectedLayout>
                  <AuditDetail />
                </ProtectedLayout>
              }
            />
            <Route
              path="/create"
              element={
                <ProtectedLayout>
                  <CreateAudit />
                </ProtectedLayout>
              }
            />
            <Route
              path="/verify"
              element={
                <ProtectedLayout>
                  <VerifyAudit />
                </ProtectedLayout>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedLayout>
                  <Reports />
                </ProtectedLayout>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </Web3Provider>
    </AuthProvider>
  );
}
