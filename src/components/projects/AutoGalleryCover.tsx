'use client';

import React, { useEffect, useState } from 'react';
import { ImageIcon } from 'lucide-react';
import type { ProjectMediaItem } from '@/types';
import { resolveMediaUrl } from '@/components/projects/MediaGalleryInput';

interface AutoGalleryCoverProps {
  items: ProjectMediaItem[];
  alt: string;
  className?: string;
  intervalMs?: number;
  showCountBadge?: boolean;
}

export function AutoGalleryCover({
  items,
  alt,
  className = 'h-44 w-full',
  intervalMs = 4500,
  showCountBadge = true,
}: AutoGalleryCoverProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [items.length]);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [paused, items.length, intervalMs]);

  if (!items || items.length === 0) return null;

  return (
    <div
      className={`relative overflow-hidden bg-[#070a10] ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {items.map((item, idx) => {
        const src = resolveMediaUrl(item);
        const isActive = idx === activeIndex;
        return (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={item.id || `${idx}-${src}`}
            src={src}
            alt={item.caption || alt}
            loading={idx === 0 ? 'eager' : 'lazy'}
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-in-out ${
              isActive
                ? 'scale-105 opacity-100'
                : 'scale-100 opacity-0 pointer-events-none'
            }`}
          />
        );
      })}

      {/* Delikatny gradient na dole dla czytelności wskaźników */}
      {items.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/70 to-transparent" />
      )}

      {showCountBadge && (
        <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-black/70 px-2 py-0.5 font-mono text-[10px] text-white backdrop-blur-sm">
          <ImageIcon className="h-3 w-3 text-sky-400" />
          {items.length}
        </span>
      )}

      {items.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex items-center justify-center gap-1.5">
          {items.map((item, idx) => (
            <span
              key={item.id || idx}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                idx === activeIndex ? 'w-5 bg-white shadow' : 'w-1.5 bg-white/45'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
