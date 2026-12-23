'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import type { ProjectMediaItem } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { resolveMediaUrl } from '@/components/projects/MediaGalleryInput';

interface MediaGalleryLightboxProps {
  items: ProjectMediaItem[];
  columnsClass?: string;
}

export function MediaGalleryLightbox({
  items,
  columnsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
}: MediaGalleryLightboxProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!items || items.length === 0) return null;

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  const handlePrev = () => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex + 1) % items.length);
  };

  return (
    <>
      <div className={`grid gap-4 ${columnsClass}`}>
        {items.map((item, idx) => {
          const src = resolveMediaUrl(item);
          if (!src) return null;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group relative overflow-hidden rounded-xl border border-slate-800 bg-[#0b0e14] text-left transition-colors hover:border-[var(--cl-accent)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={item.caption || item.kind}
                loading="lazy"
                className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
                <Badge variant={item.kind === 'concept_art' ? 'purple' : 'sky'} mono>
                  {item.kind === 'concept_art' ? 'CONCEPT ART' : 'SCREEN'}
                </Badge>
              </div>
              <div className="pointer-events-none absolute right-2.5 top-2.5 rounded-md bg-black/60 p-1 text-slate-200 opacity-0 transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3.5 w-3.5" />
              </div>
              {item.caption && (
                <p className="truncate px-3 py-2 text-xs text-slate-300">{item.caption}</p>
              )}
            </button>
          );
        })}
      </div>

      <Modal
        open={Boolean(activeItem)}
        onClose={() => setActiveIndex(null)}
        title={
          activeItem?.caption ||
          (activeItem?.kind === 'concept_art' ? 'Concept Art' : 'Screen z gry')
        }
        subtitle={
          activeIndex !== null
            ? `${activeIndex + 1} / ${items.length} • ${
                activeItem?.kind === 'concept_art' ? 'Concept Art' : 'Screenshot'
              }`
            : undefined
        }
        maxWidth="2xl"
      >
        {activeItem && (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#070a10]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveMediaUrl(activeItem)}
                alt={activeItem.caption || activeItem.kind}
                className="mx-auto max-h-[68vh] w-full object-contain"
              />
            </div>
            {items.length > 1 && (
              <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" onClick={handlePrev}>
                  <ChevronLeft className="h-4 w-4" />
                  Poprzedni
                </Button>
                <span className="font-mono text-xs text-slate-400">
                  {activeIndex !== null ? activeIndex + 1 : 1} / {items.length}
                </span>
                <Button variant="outline" size="sm" onClick={handleNext}>
                  Następny
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
