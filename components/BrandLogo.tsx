import React, { useState } from 'react';

export default function BrandLogo({ size = 50, className = '' }: { size?: number; className?: string }) {
  const candidates = ['/logo.svg', '/logo.png', '/logo.webp', '/vite.svg'];
  const [idx, setIdx] = useState(0);
  const src = candidates[Math.min(idx, candidates.length - 1)];

  return (
    <img
      src={src}
      width={size}
      height={size}
      alt="FutureLabs"
      className={`rounded ${className}`}
      decoding="async"
      loading="eager"
      onError={() => setIdx((i) => Math.min(i + 1, candidates.length - 1))}
    />
  );
}

