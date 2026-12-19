import React from 'react';
import Link from 'next/link';
import { Cpu, ExternalLink } from 'lucide-react';
import { DISCORD_URL } from '@/types';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-800/80 bg-[#0b0e14] py-10 text-sm text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-white">
            <Cpu className="h-4 w-4 text-sky-400" />
            <span>CoreLoop Project</span>
          </div>
          <p className="text-xs text-slate-500">
            Otwarta inicjatywa gamedevowa • Krótkie cykle, atomowe zadania, realne buildy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs">
          <Link href="/centrum" className="hover:text-[var(--cl-accent)]">
            Centrum Operacyjne
          </Link>
          <Link href="/projekty" className="hover:text-[var(--cl-accent)]">
            Projekty
          </Link>
          <Link href="/assety" className="hover:text-[var(--cl-accent)]">
            Assety
          </Link>
          <Link href="/hub" className="hover:text-[var(--cl-accent)]">
            Hub & Ankiety
          </Link>
          <Link href="/ekipa" className="hover:text-[var(--cl-accent)]">
            Ekipa
          </Link>
          <Link href="/postac" className="hover:text-[var(--cl-accent)]">
            Moja Postać
          </Link>
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300"
          >
            Discord CoreLoop
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
