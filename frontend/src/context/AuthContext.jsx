import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Hanya gunakan session storage (atau state) agar ketika tab/browser baru dibuka,
  // pengguna SELALU mulai dari halaman Login terlebih dahulu!
  const [user, setUser] = useState(() => {
    try {
      const savedUser = sessionStorage.getItem('trustaudit_user');
      const savedToken = sessionStorage.getItem('trustaudit_token');
      return savedUser && savedToken ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });

  const [token, setToken] = useState(() => sessionStorage.getItem('trustaudit_token') || null);
  const loading = false;

  const login = async (email, password) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password: password.trim() }),
      });

      let data;
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch (parseErr) {
        throw new Error(
          'Server backend (port 5000) belum berjalan atau mengembalikan respon yang salah.'
        );
      }

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Email atau kata sandi salah');
      }

      // Bersihkan localStorage lama jika ada
      localStorage.removeItem('trustaudit_token');
      localStorage.removeItem('trustaudit_user');

      // Simpan hanya di sessionStorage (hanya aktif selama sesi tab aktif)
      setToken(data.token);
      setUser(data.user);
      sessionStorage.setItem('trustaudit_token', data.token);
      sessionStorage.setItem('trustaudit_user', JSON.stringify(data.user));

      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    sessionStorage.removeItem('trustaudit_token');
    sessionStorage.removeItem('trustaudit_user');
    localStorage.removeItem('trustaudit_token');
    localStorage.removeItem('trustaudit_user');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
