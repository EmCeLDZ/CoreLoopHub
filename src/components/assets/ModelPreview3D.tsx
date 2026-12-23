'use client';

import React, { useEffect, useState } from 'react';
import Script from 'next/script';
import { RotateCw, Sun, Moon } from 'lucide-react';

interface ModelPreview3DProps {
  src: string;
  alt: string;
}

export function ModelPreview3D({ src, alt }: ModelPreview3DProps) {
  const [ready, setReady] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lightStudio, setLightStudio] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.customElements?.get('model-viewer')) {
      setReady(true);
    }
  }, []);

  const bgColor = lightStudio ? '#e2e8f0' : '#070a10';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0d121c] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
              autoRotate
                ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.15)] text-white'
                : 'border-slate-700 bg-[#0b0e14] text-slate-400 hover:text-white'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Auto-obrót: {autoRotate ? 'WŁ' : 'WYŁ'}
          </button>
          <button
            type="button"
            onClick={() => setLightStudio((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1 font-mono text-[11px] text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
          >
            {lightStudio ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            {lightStudio ? 'Ciemne studio' : 'Jasne studio'}
          </button>
        </div>
        <span className="font-mono text-[10px] text-slate-400">
          Przeciągnij = obrót • Scroll = zoom • PPM = przesunięcie
        </span>
      </div>

      <div
        className="relative h-[55vh] w-full overflow-hidden rounded-b-xl transition-colors"
        style={{ backgroundColor: bgColor }}
      >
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
            ...(autoRotate ? { 'auto-rotate': true } : {}),
            'shadow-intensity': '1',
            exposure: lightStudio ? '0.95' : '1.15',
            style: { width: '100%', height: '100%', backgroundColor: bgColor },
          })}
      </div>
    </div>
  );
}
