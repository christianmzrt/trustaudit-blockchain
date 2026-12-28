import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Bersihkan cache login lama di localStorage agar aplikasi selalu mulai dari halaman Login
try {
  localStorage.removeItem('trustaudit_token');
  localStorage.removeItem('trustaudit_user');
} catch (e) {}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
