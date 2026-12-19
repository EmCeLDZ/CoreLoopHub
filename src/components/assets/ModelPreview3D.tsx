'use client';

import React, { useEffect, useState } from 'react';
import Script from 'next/script';

interface ModelPreview3DProps {
  src: string;
  alt: string;
}

export function ModelPreview3D({ src, alt }: ModelPreview3DProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.customElements?.get('model-viewer')) {
      setReady(true);
    }
  }, []);

  return (
    <div className="relative h-[55vh] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#070a10]">
      <Script
        type="module"
        src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js"
        onLoad={() => setReady(true)}
      />
      {!ready && (
        <div className="flex h-full items-center justify-center font-mono text-xs text-slate-400">
          Ładowanie podglądu 3D...
        </div>
      )}
      {ready &&
        React.createElement('model-viewer', {
          src,
          alt,
          'camera-controls': true,
          'auto-rotate': true,
          'shadow-intensity': '1',
          exposure: '1.1',
          style: { width: '100%', height: '100%', backgroundColor: '#070a10' },
        })}
    </div>
  );
}
