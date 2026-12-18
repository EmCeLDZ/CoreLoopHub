'use client';

import React, { useState } from 'react';
import { AlertTriangle, Terminal } from 'lucide-react';
import { isFirebaseConfigured } from '@/lib/firebase';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export function DemoBanner() {
  const [open, setOpen] = useState(false);

  if (isFirebaseConfigured) return null;

  return (
    <>
      <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-amber-100">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong>Tryb Podglądu Demo (Read-Only):</strong> brak konfiguracji Firebase w{' '}
              <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-300">
                .env.local
              </code>
              . Przeglądasz kompletne dane startowe bez zapisu do bazy.
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            <Terminal className="h-3.5 w-3.5" />
            Instrukcja konfiguracji
          </Button>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Konfiguracja Firebase i logowania Google"
        subtitle="Aby włączyć logowanie Google oraz zapis w czasie rzeczywistym do Cloud Firestore:"
        maxWidth="xl"
      >
        <div className="space-y-4 text-sm text-slate-300">
          <ol className="list-decimal space-y-2.5 pl-5">
            <li>
              Utwórz projekt w <strong>Firebase Console</strong>, włącz{' '}
              <strong>Authentication → Google</strong> oraz utwórz bazę{' '}
              <strong>Cloud Firestore</strong>.
            </li>
            <li>
              Skopiuj plik{' '}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-sky-300">
                .env.local.example
              </code>{' '}
              jako{' '}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-sky-300">
                .env.local
              </code>{' '}
              i uzupełnij zmienne{' '}
              <code className="font-mono text-sky-300">NEXT_PUBLIC_FIREBASE_*</code> oraz{' '}
              <code className="font-mono text-sky-300">NEXT_PUBLIC_ADMIN_EMAILS</code>.
            </li>
            <li>
              Wdróż reguły bezpieczeństwa z pliku{' '}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-sky-300">
                firestore.rules
              </code>{' '}
              w zakładce Firestore → Rules.
            </li>
            <li>
              Zrestartuj serwer deweloperski (<code className="font-mono">npm run dev</code>),
              zaloguj się kontem admina i użyj przycisku <strong>Zaseeduj bazę Firestore</strong>{' '}
              w Panelu Admina.
            </li>
          </ol>

          <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b0e14] p-4 font-mono text-xs text-sky-300">
{`NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_ADMIN_EMAILS=twoj.email@gmail.com`}
          </pre>
        </div>
      </Modal>
    </>
  );
}
