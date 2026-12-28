import React from 'react';

export default function RiskBadge({ risk }) {
  switch (risk?.toLowerCase()) {
    case 'kritis':
      return (
        <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-md ta-badge-red whitespace-nowrap">
          Kritis
        </span>
      );
    case 'tinggi':
      return (
        <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-md ta-badge-orange whitespace-nowrap">
          Tinggi
        </span>
      );
    case 'sedang':
      return (
        <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-md ta-badge-yellow whitespace-nowrap">
          Sedang
        </span>
      );
    default:
      return (
        <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-md ta-badge-green whitespace-nowrap">
          Rendah
        </span>
      );
  }
}
