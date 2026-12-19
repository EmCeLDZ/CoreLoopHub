'use client';

import React, { Suspense } from 'react';
import { AssetVault } from '@/components/assets/AssetVault';

export default function AssetyPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <span
          className="font-mono text-xs uppercase tracking-widest"
          style={{ color: 'var(--cl-accent)' }}
        >
          Centralny Magazyn Assetów
        </span>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Pliki, modele, audio i buildy w jednym miejscu
        </h1>
        <p className="text-sm text-slate-400">
          Hierarchia katalogów per projekt, aby graficy, dźwiękowcy i testerzy mogli wrzucać
          zasoby bez zaśmiecania repozytorium kodu.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-slate-800 bg-[var(--cl-bg-surface)] p-8 text-sm text-slate-400">
            Ładowanie Magazynu Assetów...
          </div>
        }
      >
        <AssetVault />
      </Suspense>
    </div>
  );
}
