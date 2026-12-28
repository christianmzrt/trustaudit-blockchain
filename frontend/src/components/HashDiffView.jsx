import React from 'react';

export default function HashDiffView({ referenceHash = '', currentHash = '', isValid = true }) {
  const current = String(currentHash || '');
  const ref = String(referenceHash || '');

  if (!current) {
    return <span>-</span>;
  }

  if (isValid || !ref || current.toLowerCase() === ref.toLowerCase()) {
    return (
      <span className="break-all font-semibold" style={{ color: '#14532D' }}>
        {current}
      </span>
    );
  }

  const refLower = ref.toLowerCase();
  const curLower = current.toLowerCase();

  return (
    <span className="break-all" aria-label={current}>
      {current.split('').map((ch, idx) => {
        const isPrefix = idx < 2 && current.startsWith('0x');
        const differs = !isPrefix && curLower[idx] !== refLower[idx];
        return (
          <span key={idx} className={differs ? 'ta-hash-char-diff' : ''}>
            {ch}
          </span>
        );
      })}
    </span>
  );
}
