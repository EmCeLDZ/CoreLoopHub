'use client';

import React, { useEffect, useState } from 'react';
import { ImagePlus, Link2, Star, Trash2, Upload } from 'lucide-react';
import { type ProjectMediaItem } from '@/types';
import { sanitizeSafeUrl } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';

interface MediaGalleryInputProps {
  value: ProjectMediaItem[];
  onChange: (next: ProjectMediaItem[]) => void;
  projectSlug?: string;
  maxItems?: number;
}

const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB

export function resolveMediaUrl(item: ProjectMediaItem): string {
  if (item.driveFileId) {
    return `/api/drive/stream/${encodeURIComponent(item.driveFileId)}`;
  }
  return sanitizeSafeUrl(item.url) ?? '';
}

export function MediaGalleryInput({
  value,
  onChange,
  projectSlug = '00_Gielda_Pomyslow',
  maxItems = 6,
}: MediaGalleryInputProps) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [driveEnabled, setDriveEnabled] = useState(false);
  const [mode, setMode] = useState<'drive' | 'link'>('link');
  const [kind, setKind] = useState<'concept_art' | 'screenshot'>('concept_art');
  const [caption, setCaption] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch('/api/drive/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean } | null) => {
        if (data?.configured) {
          setDriveEnabled(true);
          setMode('drive');
        }
      })
      .catch(() => {
        // leave link mode
      });
  }, []);

  const canAddMore = value.length < maxItems;

  const handleAddLink = () => {
    if (!canAddMore) {
      showToast(`Maksymalnie ${maxItems} grafik w galerii`, 'warning');
      return;
    }
    const safe = sanitizeSafeUrl(linkUrl);
    if (!safe) {
      showToast('Podaj poprawny link do obrazu zaczynający się od https://', 'warning');
      return;
    }
    const item: ProjectMediaItem = {
      id: `media-${Date.now().toString(36)}`,
      url: safe,
      kind,
      ...(caption.trim() ? { caption: caption.trim().slice(0, 100) } : {}),
    };
    onChange([...value, item]);
    setLinkUrl('');
    setCaption('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!canAddMore) {
      showToast(`Maksymalnie ${maxItems} grafik w galerii`, 'warning');
      return;
    }
    if (!user) {
      showToast('Zaloguj się przez Google, aby przesyłać obrazy', 'warning');
      return;
    }
    if (!/\.(png|jpe?g|webp|gif)$/i.test(file.name)) {
      showToast('Wybierz obraz w formacie PNG, JPG, WEBP lub GIF', 'warning');
      return;
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      showToast('Obraz musi mieć rozmiar większy niż 0 B i maksymalnie 20 MB', 'warning');
      return;
    }

    setUploading(true);
    try {
      const idToken = await user.getIdToken();
      const initRes = await fetch('/api/drive/init-upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || 'image/png',
          fileSize: file.size,
          projectSlug,
          folderId: '01_Concept_2D_UI',
          uploaderName: profile?.displayName || user.displayName || '',
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok || !initData.uploadUrl) {
        throw new Error(initData.error || 'Nie udało się rozpocząć przesyłania obrazu.');
      }

      const CHUNK_SIZE = 8 * 1024 * 1024;
      let offset = 0;
      let driveFileId = '';
      while (offset < file.size) {
        const end = Math.min(offset + CHUNK_SIZE, file.size);
        const chunkRes = await fetch(initData.uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Range': `bytes ${offset}-${end - 1}/${file.size}`,
            'Content-Type': file.type || 'image/png',
          },
          body: file.slice(offset, end),
        });
        if (chunkRes.status === 308) {
          offset = end;
        } else if (chunkRes.ok) {
          const doneJson = (await chunkRes.json()) as { id?: string };
          driveFileId = doneJson.id ?? '';
          offset = file.size;
        } else {
          throw new Error(`Błąd wysyłania obrazu (HTTP ${chunkRes.status}).`);
        }
      }

      if (!driveFileId) {
        throw new Error('Brak identyfikatora przesłanego obrazu.');
      }

      const finRes = await fetch('/api/drive/finalize-upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ driveFileId }),
      });
      const finData = await finRes.json();
      if (!finRes.ok) {
        throw new Error(finData.error || 'Nie udało się zapisać uprawnień obrazu.');
      }

      const newItem: ProjectMediaItem = {
        id: `media-${Date.now().toString(36)}`,
        url: finData.fileUrl || `/api/drive/stream/${encodeURIComponent(driveFileId)}`,
        driveFileId,
        kind,
        ...(caption.trim() ? { caption: caption.trim().slice(0, 100) } : {}),
      };
      onChange([...value, newItem]);
      setCaption('');
      showToast('Dodano grafikę do galerii', 'success');
    } catch (err) {
      console.error(err);
      showToast(
        'Nie udało się przesłać obrazu',
        'error',
        err instanceof Error ? err.message : 'Spróbuj ponownie lub wklej link https://.'
      );
    } finally {
      setUploading(false);
    }
  };

  const setAsCover = (index: number) => {
    if (index <= 0) return;
    const copy = [...value];
    const [picked] = copy.splice(index, 1);
    onChange([picked, ...copy]);
  };

  const removeItem = (id: string) => {
    onChange(value.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0b0e14]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
          <ImagePlus className="h-4 w-4 text-sky-400" />
          Screeny & Concept Arty ({value.length}/{maxItems})
        </span>
        <div className="inline-flex rounded-lg border border-slate-800 bg-[#111622] p-0.5 font-mono text-[11px]">
          {driveEnabled && (
            <button
              type="button"
              onClick={() => setMode('drive')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 transition-colors ${
                mode === 'drive' ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Upload className="h-3 w-3" />
              Prześlij obraz
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('link')}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 transition-colors ${
              mode === 'link' ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Link2 className="h-3 w-3" />
            Link https://
          </button>
        </div>
      </div>

      {canAddMore && (
        <div className="grid gap-2 sm:grid-cols-12">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as 'concept_art' | 'screenshot')}
            className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white sm:col-span-3"
          >
            <option value="concept_art">Concept Art</option>
            <option value="screenshot">Screen z gry</option>
          </select>

          <input
            type="text"
            maxLength={100}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Podpis (opcjonalnie)"
            className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white sm:col-span-4"
          />

          {mode === 'drive' ? (
            <label
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 sm:col-span-5 ${
                uploading ? 'pointer-events-none opacity-60' : ''
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Przesyłanie...' : 'Wybierz PNG/JPG/WEBP'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
            </label>
          ) : (
            <div className="flex gap-1.5 sm:col-span-5">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://.../grafika.png"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 font-mono text-xs text-white"
              />
              <Button type="button" size="sm" variant="primary" onClick={handleAddLink}>
                Dodaj
              </Button>
            </div>
          )}
        </div>
      )}

      {value.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {value.map((item, idx) => {
            const imgSrc = resolveMediaUrl(item);
            return (
              <div
                key={item.id}
                className="group relative overflow-hidden rounded-lg border border-slate-800 bg-[#111622]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgSrc}
                  alt={item.caption || item.kind}
                  className="h-24 w-full object-cover"
                />
                <div className="flex items-center justify-between gap-1 px-2 py-1 text-[10px]">
                  <span className="truncate font-mono uppercase text-slate-300">
                    {idx === 0 ? '★ Okładka' : item.kind === 'concept_art' ? 'Concept' : 'Screen'}
                  </span>
                  <div className="flex items-center gap-1">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => setAsCover(idx)}
                        title="Ustaw jako okładkę"
                        className="rounded p-0.5 text-amber-300 hover:bg-slate-800"
                      >
                        <Star className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      title="Usuń grafikę"
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
