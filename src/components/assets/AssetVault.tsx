'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Box,
  CheckCircle2,
  CloudUpload,
  Copy,
  ExternalLink,
  Eye,
  FileAudio,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Link2,
  LogIn,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ASSET_FOLDERS,
  ASSET_STATUSES,
  type AssetFolderId,
  type AssetItem,
  type AssetStatus,
} from '@/types';
import { formatBytesPL, formatDateTimePL, sanitizeSafeUrl } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ModelPreview3D } from '@/components/assets/ModelPreview3D';

interface DriveStatusResponse {
  configured: boolean;
  maxFileSizeMb: number;
  allowedExtensions: string[];
}

function getFolderIcon(folderId: AssetFolderId) {
  switch (folderId) {
    case '01_Concept_2D_UI':
      return ImageIcon;
    case '02_Modele_3D_Tekstury':
      return Box;
    case '03_Animacje_VFX':
      return Sparkles;
    case '04_Audio_Muzyka':
      return FileAudio;
    case '05_Design_Dokumenty':
      return FileText;
    case '06_Buildy_Playtesty':
      return Package;
    default:
      return Folder;
  }
}

export function AssetVault() {
  const searchParams = useSearchParams();
  const initialProjectParam = searchParams.get('projekt') ?? '';
  const initialTaskParam = searchParams.get('zadanie') ?? '';

  const { user, profile, loading: authLoading, isPmOrAdmin, isDemoMode, signInWithGoogle } =
    useAuth();
  const { projects, tasks, users, assets, addAsset, editAsset, removeAsset } = useData();
  const { showToast } = useToast();

  const [driveStatus, setDriveStatus] = useState<DriveStatusResponse>({
    configured: false,
    maxFileSizeMb: 5120,
    allowedExtensions: [],
  });
  const [uploadProgress, setUploadProgress] = useState<{
    percent: number;
    uploadedBytes: number;
    totalBytes: number;
    fileIndex: number;
    totalFiles: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<AssetItem | null>(null);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectParam);
  const [selectedFolderId, setSelectedFolderId] = useState<'ALL' | AssetFolderId>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AssetStatus>('ALL');
  const [search, setSearch] = useState('');

  // Modal dodawania assetu
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<'drive_upload' | 'external_link'>(
    'external_link'
  );
  const [filesQueue, setFilesQueue] = useState<File[]>([]);
  const [formProjectId, setFormProjectId] = useState('');
  const [formFolderId, setFormFolderId] = useState<AssetFolderId>('01_Concept_2D_UI');
  const [formName, setFormName] = useState('');
  const [formVersion, setFormVersion] = useState('v1.0');
  const [formStatus, setFormStatus] = useState<AssetStatus>('WIP');
  const [formTaskId, setFormTaskId] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/drive/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: DriveStatusResponse | null) => {
        if (data) {
          setDriveStatus(data);
          setUploadMode(data.configured ? 'drive_upload' : 'external_link');
        }
      })
      .catch(() => {
        // leave default unconfigured state
      });
  }, []);

  useEffect(() => {
    if (!selectedProjectId && projects.length > 0) {
      setSelectedProjectId(initialProjectParam || projects[0].id);
    }
  }, [projects, selectedProjectId, initialProjectParam]);

  useEffect(() => {
    if (initialTaskParam && projects.length > 0) {
      const targetProj = initialProjectParam || projects[0].id;
      setFormProjectId(targetProj);
      setFormTaskId(initialTaskParam);
      setFormFolderId('01_Concept_2D_UI');
      setUploadMode(driveStatus.configured ? 'drive_upload' : 'external_link');
      setUploadOpen(true);
    }
  }, [initialTaskParam, initialProjectParam, projects, driveStatus.configured]);

  const getAssetPreviewKind = (
    asset: AssetItem
  ): 'model3d' | 'image' | 'audio' | 'video' | 'doc' | null => {
    if (!asset.driveFileId) return null;
    const lower = asset.name.toLowerCase();
    if (/\.(glb|gltf)$/.test(lower)) return 'model3d';
    if (/\.(png|jpe?g|webp|svg|gif)$/.test(lower)) return 'image';
    if (/\.(mp3|wav|ogg|flac)$/.test(lower)) return 'audio';
    if (/\.(mp4|webm)$/.test(lower)) return 'video';
    if (/\.(pdf|txt|md)$/.test(lower)) return 'doc';
    return null;
  };

  const canPreviewDriveAsset = (asset: AssetItem): boolean => {
    return getAssetPreviewKind(asset) !== null;
  };

  const handleCopyAssetLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Skopiowano link do assetu', 'success');
    } catch {
      showToast('Nie udało się skopiować linku', 'error');
    }
  };

  const userMap = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);
  const taskMap = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const projectAssets = useMemo(
    () =>
      selectedProjectId
        ? assets.filter((a) => a.projectId === selectedProjectId)
        : assets,
    [assets, selectedProjectId]
  );

  const visibleAssets = useMemo(() => {
    return projectAssets
      .filter((a) => {
        if (selectedFolderId !== 'ALL' && a.folderId !== selectedFolderId) return false;
        if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const ok =
            a.name.toLowerCase().includes(q) ||
            a.description.toLowerCase().includes(q) ||
            a.version.toLowerCase().includes(q);
          if (!ok) return false;
        }
        return true;
      })
      .sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [projectAssets, selectedFolderId, statusFilter, search]);

  const openAddModal = () => {
    setFormProjectId(selectedProjectId || projects[0]?.id || '');
    setFormFolderId(selectedFolderId === 'ALL' ? '01_Concept_2D_UI' : selectedFolderId);
    setFormName('');
    setFormVersion('v1.0');
    setFormStatus('WIP');
    setFormTaskId('');
    setFormUrl('');
    setFormDesc('');
    setFilesQueue([]);
    setUploadError(null);
    setUploadMode(driveStatus.configured ? 'drive_upload' : 'external_link');
    setUploadOpen(true);
  };

  const handleSelectedFiles = (list: FileList | File[] | null) => {
    if (!list) return;
    const valid = Array.from(list).filter((f) => f.size > 0);
    if (valid.length === 0) {
      setUploadError('Wybrane pliki są puste (0 B).');
      return;
    }
    setUploadError(null);
    setFilesQueue(valid);
    if (!formName.trim()) {
      if (valid.length === 1) {
        setFormName(valid[0].name);
      } else {
        const rel = (valid[0] as File & { webkitRelativePath?: string }).webkitRelativePath;
        const folderBase = rel?.split('/')[0]?.trim();
        setFormName(folderBase || `Paczka_${valid.length}_plikow`);
      }
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user && !isDemoMode) return;

    const targetProject = projectMap.get(formProjectId);
    if (!targetProject) {
      showToast('Wybierz projekt docelowy', 'warning');
      return;
    }

    setSubmitting(true);
    setUploadError(null);
    try {
      let finalUrl = '';
      let driveFileId: string | undefined;
      let mimeType: string | undefined;
      let fileSizeBytes: number | undefined;
      let finalName = formName.trim();
      let storageSource: AssetItem['storageSource'] = 'external_link';

      if (uploadMode === 'drive_upload') {
        if (filesQueue.length === 0) {
          setUploadError('Wybierz plik lub folder do wysłania.');
          showToast('Wybierz plik lub folder do wysłania', 'warning');
          setSubmitting(false);
          return;
        }
        const maxBytes = driveStatus.maxFileSizeMb * 1024 * 1024;
        const oversized = filesQueue.find((f) => f.size > maxBytes);
        if (oversized) {
          showToast(
            `Plik ${oversized.name} przekracza limit ${driveStatus.maxFileSizeMb} MB`,
            'warning',
            'Większe paczki wrzuć ręcznie na Drive i wklej link.'
          );
          setSubmitting(false);
          return;
        }
        if (!user) {
          showToast('Zaloguj się przez Google, aby wysyłać pliki', 'warning');
          setSubmitting(false);
          return;
        }

        const idToken = await user.getIdToken();
        const isPack = filesQueue.length > 1;
        const packTitle = finalName || `Paczka_${filesQueue.length}_plikow`;
        const CHUNK_SIZE = 8 * 1024 * 1024; // 8 MB (wielokrotność 256 KiB)

        let totalPackBytes = 0;
        let lastPackFolderUrl = '';
        let singleDriveData: {
          fileUrl: string;
          driveFileId: string;
          mimeType: string;
          fileSizeBytes: number;
          name: string;
        } | null = null;

        for (let i = 0; i < filesQueue.length; i += 1) {
          const currentFile = filesQueue[i];

          // 1. Inicjacja sesji Resumable Upload na serwerze (omija limit 32 MB Cloud Run!)
          const initRes = await fetch('/api/drive/init-upload', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              fileName: currentFile.name,
              mimeType: currentFile.type || 'application/octet-stream',
              fileSize: currentFile.size,
              projectSlug: targetProject.slug,
              folderId: formFolderId,
              uploaderName: profile?.displayName || user.displayName || '',
              ...(isPack ? { packName: packTitle } : {}),
            }),
          });
          const initData = await initRes.json();
          if (!initRes.ok || !initData.uploadUrl) {
            throw new Error(
              initData.error || `Nie udało się rozpocząć sesji uploadu (${currentFile.name}).`
            );
          }
          if (initData.packFolderUrl) {
            lastPackFolderUrl = initData.packFolderUrl;
          }

          // 2. Bezpośrednie wysyłanie w paczkach po 8 MB na Google Drive z paskiem postępu
          const totalBytes = currentFile.size;
          let offset = 0;
          let driveUploadedId = '';
          setUploadProgress({
            percent: 0,
            uploadedBytes: 0,
            totalBytes,
            fileIndex: i + 1,
            totalFiles: filesQueue.length,
          });

          while (offset < totalBytes) {
            const end = Math.min(offset + CHUNK_SIZE, totalBytes);
            const chunk = currentFile.slice(offset, end);

            const chunkRes = await fetch(initData.uploadUrl, {
              method: 'PUT',
              headers: {
                'Content-Range': `bytes ${offset}-${end - 1}/${totalBytes}`,
                'Content-Type': currentFile.type || 'application/octet-stream',
              },
              body: chunk,
            });

            if (chunkRes.status === 308) {
              offset = end;
              setUploadProgress({
                percent: Math.round((offset / totalBytes) * 100),
                uploadedBytes: offset,
                totalBytes,
                fileIndex: i + 1,
                totalFiles: filesQueue.length,
              });
            } else if (chunkRes.ok) {
              const doneJson = (await chunkRes.json()) as { id?: string };
              driveUploadedId = doneJson.id ?? '';
              offset = totalBytes;
              setUploadProgress({
                percent: 100,
                uploadedBytes: totalBytes,
                totalBytes,
                fileIndex: i + 1,
                totalFiles: filesQueue.length,
              });
            } else {
              const driveErr = await chunkRes.text().catch(() => '');
              throw new Error(
                `Błąd wysyłania fragmentu pliku ${currentFile.name} (HTTP ${chunkRes.status})${driveErr ? `: ${driveErr.slice(0, 160)}` : ''}`
              );
            }
          }

          if (!driveUploadedId) {
            throw new Error(
              `Google Drive nie zwrócił identyfikatora wysłanego pliku (${currentFile.name}).`
            );
          }

          // 3. Ustawienie uprawnienia tylko do odczytu po linku i pobranie metadanych
          const finRes = await fetch('/api/drive/finalize-upload', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ driveFileId: driveUploadedId }),
          });
          const data = await finRes.json();
          if (!finRes.ok) {
            throw new Error(
              data.error || `Błąd finalizacji pliku na Dysku Google (${currentFile.name}).`
            );
          }

          totalPackBytes += currentFile.size;
          if (!isPack) {
            singleDriveData = data;
          }
        }

        if (isPack) {
          finalUrl = lastPackFolderUrl;
          fileSizeBytes = totalPackBytes;
          finalName = packTitle;
          storageSource = 'google_drive';
        } else if (singleDriveData) {
          finalUrl = singleDriveData.fileUrl;
          driveFileId = singleDriveData.driveFileId;
          mimeType = singleDriveData.mimeType;
          fileSizeBytes = singleDriveData.fileSizeBytes;
          finalName = finalName || singleDriveData.name || filesQueue[0].name;
          storageSource = 'google_drive';
        }
      } else {
        const safe = sanitizeSafeUrl(formUrl);
        if (!safe) {
          showToast('Podaj poprawny link zaczynający się od https://', 'warning');
          setSubmitting(false);
          return;
        }
        finalUrl = safe;
        if (!finalName) {
          showToast('Podaj nazwę assetu', 'warning');
          setSubmitting(false);
          return;
        }
      }

      const nowIso = new Date().toISOString();
      const assetPayload: AssetItem = {
        id: `asset-${Date.now().toString(36)}`,
        projectId: formProjectId,
        folderId: formFolderId,
        name: finalName,
        description: formDesc.trim(),
        fileUrl: finalUrl,
        ...(driveFileId ? { driveFileId } : {}),
        ...(mimeType ? { mimeType } : {}),
        ...(fileSizeBytes ? { fileSizeBytes } : {}),
        version: formVersion.trim() || 'v1.0',
        status: formStatus,
        uploaderId: user?.uid || 'demo-emce',
        ...(formTaskId ? { taskId: formTaskId } : {}),
        storageSource,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const ok = await addAsset(assetPayload);
      if (ok) {
        setUploadOpen(false);
      }
    } catch (err) {
      console.error(err);
      const msg =
        err instanceof Error ? err.message : 'Nie udało się dodać assetu.';
      setUploadError(msg);
      showToast('Nie udało się dodać assetu', 'error', msg);
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  if (!isDemoMode && !authLoading && !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Card className="space-y-4 py-12 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border"
            style={{
              borderColor: 'rgb(var(--cl-accent-rgb) / 0.4)',
              backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.12)',
              color: 'var(--cl-accent)',
            }}
          >
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-white">Magazyn Assetów dla zalogowanych</h1>
          <p className="mx-auto max-w-md text-sm text-slate-400">
            Dostęp do katalogów i przesyłania plików mają wyłącznie zalogowani członkowie
            CoreLoop Project.
          </p>
          <div className="pt-2">
            <Button size="lg" onClick={signInWithGoogle}>
              <LogIn className="h-4 w-4" />
              Zaloguj przez Google
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const projectTasks = tasks.filter((t) => t.projectId === formProjectId);

  return (
    <div className="space-y-6">
      {/* Status magazynu plików */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-slate-800">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              driveStatus.configured
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                : 'border-slate-700 bg-slate-800/70 text-slate-300'
            }`}
          >
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-white">Magazyn plików zespołu</h2>
              {driveStatus.configured ? (
                <Badge variant="emerald" mono>
                  <CheckCircle2 className="h-3 w-3" />
                  Upload aktywny
                </Badge>
              ) : (
                <Badge variant="slate" mono>
                  Tryb linków
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {driveStatus.configured
                ? `Przesyłanie plików do ${Math.round(driveStatus.maxFileSizeMb / 1024)} GB na plik z automatycznym podziałem na projekty i kategorie.`
                : 'Dodawaj zasoby przez linki zewnętrzne (Dysk Google, Fab, itch.io) z podziałem na projekty i kategorie.'}
            </p>
          </div>
        </div>

        <Button variant="primary" size="sm" onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Dodaj asset
        </Button>
      </Card>

      {/* Explorer: drzewo folderów + lista plików */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Lewy panel: Projekt & Hierarchia folderów */}
        <Card className="space-y-4 lg:col-span-4 xl:col-span-3">
          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Projekt
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => {
                setSelectedProjectId(e.target.value);
                setSelectedFolderId('ALL');
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Hierarchia folderów
            </p>

            <button
              type="button"
              onClick={() => setSelectedFolderId('ALL')}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                selectedFolderId === 'ALL'
                  ? 'border-[rgb(var(--cl-accent-rgb)/0.45)] bg-[rgb(var(--cl-accent-rgb)/0.14)] text-white'
                  : 'border-transparent text-slate-300 hover:bg-slate-800/70'
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <FolderOpen className="h-4 w-4" style={{ color: 'var(--cl-accent)' }} />
                Wszystkie pliki
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {projectAssets.length}
              </span>
            </button>

            {ASSET_FOLDERS.map((folder) => {
              const Icon = getFolderIcon(folder.id);
              const count = projectAssets.filter((a) => a.folderId === folder.id).length;
              const active = selectedFolderId === folder.id;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setSelectedFolderId(folder.id)}
                  className={`flex w-full items-start justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-[rgb(var(--cl-accent-rgb)/0.45)] bg-[rgb(var(--cl-accent-rgb)/0.14)] text-white'
                      : 'border-transparent text-slate-300 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-medium">{folder.label}</span>
                      <span className="block truncate text-[10px] text-slate-500">
                        {folder.description}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400">{count}</span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Prawy panel: Lista plików */}
        <div className="space-y-4 lg:col-span-8 xl:col-span-9">
          <Card className="flex flex-wrap items-center gap-3 p-4">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Szukaj po nazwie, opisie lub wersji..."
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] py-2 pl-9 pr-3 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['ALL', ...ASSET_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                    statusFilter === st
                      ? 'border-[rgb(var(--cl-accent-rgb)/0.45)] bg-[rgb(var(--cl-accent-rgb)/0.14)] text-white'
                      : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
                  }`}
                >
                  {st === 'ALL' ? 'Wszystkie' : st}
                </button>
              ))}
            </div>
          </Card>

          {visibleAssets.length === 0 ? (
            <EmptyState
              icon={CloudUpload}
              title="Brak assetów w tym folderze"
              description="Wrzuć pierwszy plik graficzny, model 3D, dźwięk lub dokumentację, aby nie zaśmiecać repozytorium kodu."
              action={
                <Button variant="primary" size="sm" onClick={openAddModal}>
                  <Plus className="h-4 w-4" />
                  Dodaj pierwszy asset
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {visibleAssets.map((asset) => {
                const Icon = getFolderIcon(asset.folderId);
                const uploader = userMap.get(asset.uploaderId);
                const linkedTask = asset.taskId ? taskMap.get(asset.taskId) : undefined;
                const safeUrl = sanitizeSafeUrl(asset.fileUrl);
                const canModify = Boolean(
                  user && (isPmOrAdmin || asset.uploaderId === user.uid)
                );

                return (
                  <Card key={asset.id} glow className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                        style={{
                          borderColor: 'rgb(var(--cl-accent-rgb) / 0.3)',
                          backgroundColor: 'rgb(var(--cl-accent-rgb) / 0.1)',
                          color: 'var(--cl-accent)',
                        }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-bold text-white">
                            {asset.name}
                          </h3>
                          <Badge variant="sky" mono>
                            {asset.version}
                          </Badge>
                          <Badge
                            variant={
                              asset.storageSource === 'google_drive' ? 'emerald' : 'slate'
                            }
                            mono
                          >
                            {asset.storageSource === 'google_drive'
                              ? 'Google Drive'
                              : 'Link'}
                          </Badge>
                        </div>

                        {asset.description && (
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {asset.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] text-slate-500">
                          <span>{asset.folderId}</span>
                          <span>•</span>
                          <span>{uploader?.displayName ?? 'Twórca'}</span>
                          <span>•</span>
                          <span>{formatDateTimePL(asset.updatedAt)}</span>
                          {asset.fileSizeBytes ? (
                            <>
                              <span>•</span>
                              <span>{formatBytesPL(asset.fileSizeBytes)}</span>
                            </>
                          ) : null}
                          {linkedTask && (
                            <Badge variant="amber" mono>
                              Zadanie: {linkedTask.title}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {canModify ? (
                        <select
                          value={asset.status}
                          onChange={(e) =>
                            editAsset(asset.id, { status: e.target.value as AssetStatus })
                          }
                          className="rounded-lg border border-slate-700 bg-[#0b0e14] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
                        >
                          {ASSET_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Badge
                          variant={
                            asset.status === 'Zatwierdzone'
                              ? 'emerald'
                              : asset.status === 'Do przeglądu'
                              ? 'amber'
                              : 'slate'
                          }
                        >
                          {asset.status}
                        </Badge>
                      )}

                      {canPreviewDriveAsset(asset) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPreviewAsset(asset)}
                          title="Szybki podgląd"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Podgląd
                        </Button>
                      )}

                      {safeUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyAssetLink(safeUrl)}
                          title="Kopiuj link"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      {safeUrl && (
                        <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm">
                            Otwórz
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        </a>
                      )}

                      {canModify && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAsset(asset.id)}
                          className="text-slate-500 hover:text-red-400"
                          title="Usuń wpis"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal dodawania assetu */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Dodaj asset do Magazynu"
        subtitle="Wszystkie pliki są uporządkowane według projektu i kategorii — bez zaśmiecania repozytorium kodu."
        maxWidth="xl"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setUploadMode('drive_upload')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all ${
                uploadMode === 'drive_upload'
                  ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.15)] text-white'
                  : 'border-slate-800 bg-[#0b0e14] text-slate-400'
              }`}
            >
              <Upload className="h-4 w-4" />
              Prześlij plik
            </button>
            <button
              type="button"
              onClick={() => setUploadMode('external_link')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all ${
                uploadMode === 'external_link'
                  ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.15)] text-white'
                  : 'border-slate-800 bg-[#0b0e14] text-slate-400'
              }`}
            >
              <Link2 className="h-4 w-4" />
              Dodaj link (Drive / Inny)
            </button>
          </div>

          {uploadMode === 'drive_upload' && !driveStatus.configured && (
            <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-3 text-xs text-slate-300">
              Bezpośrednie przesyłanie plików jest chwilowo niedostępne. Skorzystaj z zakładki{' '}
              <strong>Dodaj link</strong>.
            </div>
          )}

          {uploadMode === 'drive_upload' ? (
            <div className="space-y-3">
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Wybierz pliki lub cały folder z teksturami (Resumable Upload — max{' '}
                {Math.round(driveStatus.maxFileSizeMb / 1024)} GB / plik)
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleSelectedFiles(e.dataTransfer.files);
                }}
                className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                  isDragging
                    ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.12)]'
                    : 'border-slate-700 bg-[#0b0e14]'
                }`}
              >
                <CloudUpload
                  className="mx-auto mb-2 h-7 w-7"
                  style={{ color: isDragging ? 'var(--cl-accent)' : '#64748b' }}
                />
                <p className="mb-3 text-xs text-slate-300">
                  {filesQueue.length === 1 ? (
                    <>
                      Wybrano: <strong className="text-white">{filesQueue[0].name}</strong> (
                      {formatBytesPL(filesQueue[0].size)})
                    </>
                  ) : filesQueue.length > 1 ? (
                    <>
                      Wybrano paczkę:{' '}
                      <strong className="text-white">{filesQueue.length} plików</strong> (
                      {formatBytesPL(
                        filesQueue.reduce((acc, f) => acc + f.size, 0)
                      )}
                      )
                    </>
                  ) : (
                    'Przeciągnij i upuść pliki tutaj albo wybierz pliki / cały folder poniżej'
                  )}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <label className="cursor-pointer rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700">
                    Wybierz pliki
                    <input
                      type="file"
                      multiple
                      disabled={submitting}
                      onChange={(e) => handleSelectedFiles(e.target.files)}
                      className="hidden"
                    />
                  </label>
                  <label className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800">
                    Wybierz cały folder
                    <input
                      type="file"
                      multiple
                      disabled={submitting}
                      {...({
                        webkitdirectory: '',
                        directory: '',
                      } as React.InputHTMLAttributes<HTMLInputElement>)}
                      onChange={(e) => handleSelectedFiles(e.target.files)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              {uploadMode === 'drive_upload' && formProjectId && (
                <p className="font-mono text-[11px] text-slate-400">
                  Ścieżka docelowa:{' '}
                  <span style={{ color: 'var(--cl-accent)' }}>
                    {projectMap.get(formProjectId)?.slug ?? 'projekt'} / {formFolderId} /{' '}
                    {profile?.displayName || user?.displayName || 'autor'}
                    {filesQueue.length > 1
                      ? ` / ${formName.trim() || `Paczka_${filesQueue.length}_plikow`}`
                      : ''}
                  </span>
                </p>
              )}
              {uploadProgress && (
                <div className="space-y-1.5 rounded-xl border border-slate-800 bg-[#0b0e14] p-3">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span style={{ color: 'var(--cl-accent)' }}>
                      {uploadProgress.totalFiles > 1
                        ? `Plik ${uploadProgress.fileIndex}/${uploadProgress.totalFiles} • `
                        : 'Przesyłanie... '}
                      {uploadProgress.percent}%
                    </span>
                    <span className="text-slate-400">
                      {formatBytesPL(uploadProgress.uploadedBytes)} /{' '}
                      {formatBytesPL(uploadProgress.totalBytes)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${uploadProgress.percent}%`,
                        backgroundColor: 'var(--cl-accent)',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Link do pliku lub folderu (https://) *
              </label>
              <input
                type="url"
                required
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Projekt *</label>
              <select
                required
                value={formProjectId}
                onChange={(e) => {
                  setFormProjectId(e.target.value);
                  setFormTaskId('');
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Folder kategorii *
              </label>
              <select
                required
                value={formFolderId}
                onChange={(e) => setFormFolderId(e.target.value as AssetFolderId)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                {ASSET_FOLDERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Nazwa assetu *
              </label>
              <input
                type="text"
                required={uploadMode === 'external_link'}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="np. Brama_Schronu_LowPoly.fbx"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Wersja</label>
              <input
                type="text"
                value={formVersion}
                onChange={(e) => setFormVersion(e.target.value)}
                placeholder="v1.0"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 font-mono text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as AssetStatus)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                {ASSET_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Powiązane zadanie (opcjonalnie)
              </label>
              <select
                value={formTaskId}
                onChange={(e) => setFormTaskId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                <option value="">Brak powiązania</option>
                {projectTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Krótki opis (np. skala, format, uwagi dla programisty)
            </label>
            <textarea
              rows={2}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>

          {uploadError && (
            <div className="rounded-xl border border-red-500/45 bg-red-950/30 p-3 text-xs text-red-200">
              {uploadError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setUploadOpen(false)}>
              Anuluj
            </Button>
            <Button
              type="submit"
              disabled={
                submitting || (uploadMode === 'drive_upload' && !driveStatus.configured)
              }
            >
              {submitting ? 'Zapisywanie...' : 'Dodaj do Magazynu'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal szybkiego podglądu pliku z Dysku Google */}
      <Modal
        open={Boolean(previewAsset)}
        onClose={() => setPreviewAsset(null)}
        title={previewAsset?.name ?? 'Podgląd assetu'}
        subtitle={
          previewAsset
            ? `${previewAsset.version} • ${previewAsset.status} • ${previewAsset.folderId}`
            : undefined
        }
        maxWidth="2xl"
      >
        {previewAsset?.driveFileId && (() => {
          const previewKind = getAssetPreviewKind(previewAsset);
          const streamUrl = `/api/drive/stream/${encodeURIComponent(previewAsset.driveFileId)}`;
          return (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0b0e14]">
                {previewKind === 'model3d' ? (
                  <ModelPreview3D src={streamUrl} alt={previewAsset.name} />
                ) : previewKind === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={streamUrl}
                    alt={previewAsset.name}
                    className="mx-auto max-h-[65vh] w-full object-contain"
                  />
                ) : previewKind === 'audio' ? (
                  <div className="flex flex-col items-center gap-4 p-8">
                    <FileAudio className="h-12 w-12 text-slate-400" />
                    <audio controls autoPlay src={streamUrl} className="w-full max-w-lg" />
                  </div>
                ) : previewKind === 'video' ? (
                  <video
                    controls
                    autoPlay
                    src={streamUrl}
                    className="max-h-[65vh] w-full"
                  />
                ) : (
                  <iframe
                    src={`https://drive.google.com/file/d/${encodeURIComponent(previewAsset.driveFileId)}/preview`}
                    className="h-[60vh] w-full border-0"
                    allow="autoplay"
                    title={previewAsset.name}
                  />
                )}
              </div>
              <div className="flex justify-end gap-2">
                <a
                  href={sanitizeSafeUrl(previewAsset.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="primary" size="sm">
                    Otwórz w nowej karcie
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
