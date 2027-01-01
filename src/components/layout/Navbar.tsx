'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Cpu,
  FolderArchive,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { ThemeCustomizer } from '@/components/layout/ThemeCustomizer';
import { NotificationCenter } from '@/components/layout/NotificationCenter';

const NAV_LINKS = [
  { href: '/', label: 'Start', icon: Home },
  { href: '/centrum', label: 'Centrum', icon: LayoutDashboard },
  { href: '/projekty', label: 'Projekty', icon: FolderKanban },
  { href: '/assety', label: 'Assety', icon: FolderArchive },
  { href: '/hub', label: 'Hub', icon: Vote },
  { href: '/ekipa', label: 'Ekipa', icon: Users },
  { href: '/postac', label: 'Postać', icon: UserCircle2 },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isAdmin, signInWithGoogle, signOutUser, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#0b0e14]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-white transition-opacity hover:opacity-95"
        >
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg border transition-transform duration-300 group-hover:scale-105"
            style={{
              borderColor: 'rgb(var(--cl-accent-rgb) / 0.45)',
              backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.14)',
              color: 'var(--cl-accent)',
              boxShadow: '0 0 18px -4px rgb(var(--cl-accent-rgb) / 0.45)',
            }}
          >
            <Cpu className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <span className="block text-sm font-bold tracking-tight sm:text-base">
              CoreLoop Project
            </span>
            <span
              className="block font-mono text-[10px] uppercase tracking-widest"
              style={{ color: 'var(--cl-accent)' }}
            >
              Cykl #1 • Gamedev Hub
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all whitespace-nowrap',
                  active
                    ? 'border border-[rgb(var(--cl-accent-rgb)/0.4)] bg-[rgb(var(--cl-accent-rgb)/0.15)] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              href="/admin"
              className={cn(
                'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive('/admin')
                  ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : 'border border-transparent text-amber-300/90 hover:bg-amber-500/10'
              )}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-2.5 xl:flex">
          <NotificationCenter />
          <ThemeCustomizer />
          {loading ? (
            <div className="h-9 w-36 animate-pulse rounded-lg bg-slate-800" />
          ) : user ? (
            <div className="flex items-center gap-2.5">
              <Link
                href="/postac"
                className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#111622] px-2.5 py-1.5 transition-colors hover:border-sky-500/40"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={profile?.avatarUrl || user.photoURL || ''}
                  alt={profile?.displayName || user.displayName || 'Awatar'}
                  className="h-7 w-7 rounded-lg border border-slate-700 object-cover"
                />
                <div className="text-left leading-tight">
                  <span className="block max-w-[120px] truncate text-xs font-semibold text-white">
                    {profile?.displayName || user.displayName || 'Twórca'}
                  </span>
                  <span className="block font-mono text-[10px] text-sky-400">
                    Karta postaci
                  </span>
                </div>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={signOutUser}
                title="Wyloguj się"
                aria-label="Wyloguj się"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button variant="primary" size="sm" onClick={signInWithGoogle}>
              <LogIn className="h-4 w-4" />
              Zaloguj przez Google
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 xl:hidden">
          <NotificationCenter />
          <ThemeCustomizer />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800"
            aria-label="Otwórz menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-[var(--cl-bg-base)] px-4 pb-5 pt-3 xl:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium',
                    active
                      ? 'border border-sky-500/30 bg-sky-500/15 text-sky-300'
                      : 'text-slate-300 hover:bg-slate-800/70'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-amber-300 hover:bg-amber-500/10"
              >
                <ShieldCheck className="h-4 w-4" />
                Panel Admina
              </Link>
            )}
          </div>

          <div className="mt-4 border-t border-slate-800 pt-4">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <Link
                  href="/postac"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={profile?.avatarUrl || user.photoURL || ''}
                    alt="Awatar"
                    className="h-8 w-8 rounded-lg border border-slate-700 object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {profile?.displayName || user.displayName}
                    </p>
                    <p className="font-mono text-xs text-sky-400">Edytuj kartę</p>
                  </div>
                </Link>
                <Button variant="outline" size="sm" onClick={signOutUser}>
                  <LogOut className="h-4 w-4" />
                  Wyloguj
                </Button>
              </div>
            ) : (
              <Button
                variant="primary"
                className="w-full"
                onClick={() => {
                  setMobileOpen(false);
                  signInWithGoogle();
                }}
              >
                <LogIn className="h-4 w-4" />
                Zaloguj przez Google
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
