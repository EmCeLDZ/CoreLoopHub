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
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  List,
  LogIn,
  Package,
  Play,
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
  GLOBAL_BANK_PROJECT_ID,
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
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ModelPreview3D } from '@/components/assets/ModelPreview3D';
import { FbxPreview3D } from '@/components/assets/FbxPreview3D';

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
  const {
    projects,
    tasks,
    users,
    assets,
    assetFavorites,
    addAsset,
    editAsset,
    removeAsset,
    toggleAssetFavorite,
  } = useData();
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
  const [deletingAsset, setDeletingAsset] = useState<AssetItem | null>(null);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjectParam || 'ALL'
  );
  const [selectedFolderId, setSelectedFolderId] = useState<'ALL' | AssetFolderId>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AssetStatus>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');

  // Modal dodawania assetu
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<'drive_upload' | 'external_link'>(
    'external_link'
  );
  const [filesQueue, setFilesQueue] = useState<File[]>([]);
  const [formProjectId, setFormProjectId] = useState<string>(GLOBAL_BANK_PROJECT_ID);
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
    if (initialProjectParam) {
      setSelectedProjectId(initialProjectParam);
    }
  }, [initialProjectParam]);

  useEffect(() => {
    if (initialTaskParam) {
      setFormProjectId(initialProjectParam || GLOBAL_BANK_PROJECT_ID);
      setFormTaskId(initialTaskParam);
      setFormFolderId('01_Concept_2D_UI');
      setUploadMode(driveStatus.configured ? 'drive_upload' : 'external_link');
      setUploadOpen(true);
    }
  }, [initialTaskParam, initialProjectParam, driveStatus.configured]);

  const getMediaKindFromName = (
    name: string
  ): 'model3d' | 'model3d_fbx' | 'image' | 'audio' | 'video' | 'doc' | null => {
    const clean = name.toLowerCase().split('?')[0].split('#')[0];
    if (/\.(glb|gltf)$/.test(clean)) return 'model3d';
    if (/\.(fbx|obj)$/.test(clean)) return 'model3d_fbx';
    if (/\.(png|jpe?g|webp|svg|gif)$/.test(clean)) return 'image';
    if (/\.(mp3|wav|ogg|flac|m4a|webma)$/.test(clean)) return 'audio';
    if (/\.(mp4|webm)$/.test(clean)) return 'video';
    if (/\.(pdf|txt|md)$/.test(clean)) return 'doc';
    return null;
  };

  const getMediaKindFromMime = (
    mimeType?: string
  ): 'model3d' | 'model3d_fbx' | 'image' | 'audio' | 'video' | 'doc' | null => {
    if (!mimeType) return null;
    const mt = mimeType.toLowerCase();
    if (mt.startsWith('image/')) return 'image';
    if (mt.startsWith('audio/')) return 'audio';
    if (mt.startsWith('video/')) return 'video';
    if (mt === 'model/gltf-binary' || mt === 'model/gltf+json') return 'model3d';
    if (mt === 'application/pdf' || mt.startsWith('text/')) return 'doc';
    return null;
  };

  const getAssetPreviewSource = (
    asset: AssetItem
  ): {
    kind: 'model3d' | 'model3d_fbx' | 'image' | 'audio' | 'video' | 'doc';
    src: string;
    driveDocId?: string;
    label: string;
  } | null => {
    if (asset.previewFileId && asset.previewFileName) {
      const kind = getMediaKindFromName(asset.previewFileName);
      if (kind) {
        return {
          kind,
          src: `/api/drive/stream/${encodeURIComponent(asset.previewFileId)}`,
          driveDocId: asset.previewFileId,
          label: asset.previewFileName,
        };
      }
    }
    if (asset.driveFileId) {
      const kind =
        getMediaKindFromName(asset.name) ||
        getMediaKindFromMime(asset.mimeType) ||
        (asset.folderId === '04_Audio_Muzyka' &&
        !/\.(zip|rar|7z|uasset|umap|pdf|txt|md)$/i.test(asset.name)
          ? 'audio'
          : null);
      if (kind) {
        return {
          kind,
          src: `/api/drive/stream/${encodeURIComponent(asset.driveFileId)}`,
          driveDocId: asset.driveFileId,
          label: asset.name,
        };
      }
    }
    const safeUrl = sanitizeSafeUrl(asset.fileUrl);
    if (safeUrl) {
      const extKind =
        getMediaKindFromName(safeUrl) ||
        getMediaKindFromName(asset.name) ||
        getMediaKindFromMime(asset.mimeType);
      if (extKind && extKind !== 'doc' && !safeUrl.includes('drive.google.com/drive/folders')) {
        return { kind: extKind, src: safeUrl, label: asset.name };
      }
    }
    return null;
  };

  const canPreviewDriveAsset = (asset: AssetItem): boolean => {
    return getAssetPreviewSource(asset) !== null;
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

  const favoriteCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of assetFavorites) {
      map.set(f.assetId, (map.get(f.assetId) ?? 0) + 1);
    }
    return map;
  }, [assetFavorites]);

  const myFavoriteIds = useMemo(() => {
    const uid = user?.uid ?? (isDemoMode ? 'demo-emce' : '');
    return new Set(assetFavorites.filter((f) => f.userId === uid).map((f) => f.assetId));
  }, [assetFavorites, user?.uid, isDemoMode]);

  const projectAssets = useMemo(
    () =>
      selectedProjectId === 'ALL'
        ? assets
        : assets.filter((a) => a.projectId === selectedProjectId),
    [assets, selectedProjectId]
  );

  const visibleAssets = useMemo(() => {
    return projectAssets
      .filter((a) => {
        if (selectedFolderId !== 'ALL' && a.folderId !== selectedFolderId) return false;
        if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
        if (onlyFavorites && !myFavoriteIds.has(a.id)) return false;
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
  }, [projectAssets, selectedFolderId, statusFilter, onlyFavorites, myFavoriteIds, search]);

  const openAddModal = () => {
    setFormProjectId(
      selectedProjectId === 'ALL' ? GLOBAL_BANK_PROJECT_ID : selectedProjectId
    );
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

    const isGlobalBank = formProjectId === GLOBAL_BANK_PROJECT_ID;
    const targetProject = isGlobalBank ? undefined : projectMap.get(formProjectId);
    const projectSlug = targetProject?.slug || '00_Bank_Wspolny';

    setSubmitting(true);
    setUploadError(null);
    try {
      let finalUrl = '';
      let driveFileId: string | undefined;
      let previewFileId: string | undefined;
      let previewFileName: string | undefined;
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
        let previewRank = 99;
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
              projectSlug,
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
          } else {
            const kind = getMediaKindFromName(currentFile.name);
            const rank =
              kind === 'model3d'
                ? 1
                : kind === 'image'
                ? 2
                : kind === 'model3d_fbx'
                ? 3
                : kind === 'audio'
                ? 4
                : kind === 'video'
                ? 5
                : 99;
            if (rank < previewRank && data.driveFileId) {
              previewRank = rank;
              previewFileId = data.driveFileId;
              previewFileName = currentFile.name;
            }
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
        ...(previewFileId ? { previewFileId, previewFileName } : {}),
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
              <option value="ALL">Wszystkie zasoby (cały Bank)</option>
              <option value={GLOBAL_BANK_PROJECT_ID}>Wspólny Bank (bez projektu)</option>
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

            <div className="flex flex-wrap items-center gap-1.5">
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
              <button
                type="button"
                onClick={() => setOnlyFavorites((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                  onlyFavorites
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                    : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:text-white'
                }`}
                title="Pokaż tylko ulubione"
              >
                <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-rose-400 text-rose-400' : ''}`} />
                Ulubione
              </button>
              <div className="ml-1 inline-flex rounded-md border border-slate-800 bg-[#0b0e14] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`rounded p-1 transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[rgb(var(--cl-accent-rgb)/0.18)] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Widok siatki"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`rounded p-1 transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[rgb(var(--cl-accent-rgb)/0.18)] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Widok listy"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </Card>

          {visibleAssets.length === 0 ? (
            <EmptyState
              icon={CloudUpload}
              title={onlyFavorites ? 'Brak ulubionych assetów' : 'Brak assetów w tym folderze'}
              description={
                onlyFavorites
                  ? 'Kliknij serduszko przy wybranym zasobie, aby zapisać go tutaj pod ręką.'
                  : 'Wrzuć pierwszy plik graficzny, model 3D, dźwięk lub dokumentację do Wspólnego Banku albo wybranego projektu.'
              }
              action={
                onlyFavorites ? (
                  <Button variant="secondary" size="sm" onClick={() => setOnlyFavorites(false)}>
                    Pokaż wszystkie assety
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={openAddModal}>
                    <Plus className="h-4 w-4" />
                    Dodaj pierwszy asset
                  </Button>
                )
              }
            />
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid gap-4 md:grid-cols-2 xl:grid-cols-3'
                  : 'space-y-3'
              }
            >
              {visibleAssets.map((asset) => {
                const Icon = getFolderIcon(asset.folderId);
                const uploader = userMap.get(asset.uploaderId);
                const linkedTask = asset.taskId ? taskMap.get(asset.taskId) : undefined;
                const linkedProj =
                  asset.projectId && asset.projectId !== GLOBAL_BANK_PROJECT_ID
                    ? projectMap.get(asset.projectId)
                    : undefined;
                const safeUrl = sanitizeSafeUrl(asset.fileUrl);
                const previewInfo = getAssetPreviewSource(asset);
                const favCount = favoriteCounts.get(asset.id) ?? 0;
                const isFav = myFavoriteIds.has(asset.id);
                const canModify = Boolean(
                  user && (isPmOrAdmin || asset.uploaderId === user.uid)
                );

                if (viewMode === 'grid') {
                  return (
                    <Card key={asset.id} glow className="flex flex-col overflow-hidden p-0">
                      {/* Multimedialny nagłówek karty */}
                      <div className="relative border-b border-slate-800/80 bg-[#070a10]">
                        {previewInfo?.kind === 'image' ? (
                          <button
                            type="button"
                            onClick={() => setPreviewAsset(asset)}
                            className="block w-full overflow-hidden"
                            title="Powiększ obraz"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={previewInfo.src}
                              alt={asset.name}
                              loading="lazy"
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (asset.driveFileId && !img.dataset.fallback) {
                                  img.dataset.fallback = '1';
                                  img.src = `https://drive.google.com/thumbnail?id=${encodeURIComponent(asset.driveFileId)}&sz=w800`;
                                }
                              }}
                              className="h-40 w-full object-cover transition-transform duration-300 hover:scale-105"
                            />
                          </button>
                        ) : previewInfo?.kind === 'audio' ? (
                          <div className="flex h-40 flex-col items-center justify-center gap-3 px-4">
                            <FileAudio className="h-8 w-8 text-amber-400" />
                            <audio
                              controls
                              preload="none"
                              src={previewInfo.src}
                              className="h-9 w-full"
                            />
                          </div>
                        ) : previewInfo?.kind === 'model3d' || previewInfo?.kind === 'model3d_fbx' ? (
                          <div className="flex h-40 flex-col items-center justify-center gap-3 px-4 text-center">
                            <Box className="h-9 w-9 text-cyan-400" />
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => setPreviewAsset(asset)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Otwórz podgląd 3D
                            </Button>
                            {previewInfo.kind === 'model3d_fbx' && (
                              <span className="font-mono text-[10px] text-slate-400">
                                {asset.name.split('.').pop()?.toUpperCase()} (Three.js + siatka)
                              </span>
                            )}
                          </div>
                        ) : previewInfo?.kind === 'video' ? (
                          <div className="flex h-40 flex-col items-center justify-center gap-3 px-4 text-center">
                            <Play className="h-9 w-9 text-purple-400" />
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setPreviewAsset(asset)}
                            >
                              <Play className="h-3.5 w-3.5" />
                              Odtwórz wideo
                            </Button>
                          </div>
                        ) : /\.(blend|usdz)$/i.test(asset.name) ? (
                          <div className="flex h-32 flex-col items-center justify-center gap-1.5 px-4 text-center">
                            <Box className="h-8 w-8 text-sky-400/80" />
                            <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                              Model 3D ({asset.name.split('.').pop()?.toUpperCase()})
                            </span>
                            <span className="text-[10px] text-slate-500">
                              Podgląd w przeglądarce wymaga .glb / .fbx / .obj
                            </span>
                          </div>
                        ) : (
                          <div className="flex h-28 flex-col items-center justify-center gap-2 px-4 text-center">
                            <Icon className="h-8 w-8 text-slate-500" />
                            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                              {asset.folderId}
                            </span>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            user && void toggleAssetFavorite(asset.id, user.uid, isFav)
                          }
                          disabled={!user}
                          className={`absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border px-2 py-1 font-mono text-[11px] backdrop-blur-md transition-colors ${
                            isFav
                              ? 'border-rose-500/60 bg-rose-950/70 text-rose-200'
                              : 'border-slate-700/80 bg-black/60 text-slate-300 hover:border-rose-400/50 hover:text-white'
                          }`}
                          title={isFav ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                        >
                          <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-rose-400 text-rose-400' : ''}`} />
                          {favCount > 0 && <span>{favCount}</span>}
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col gap-3 p-4">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="sky" mono>
                              {asset.version}
                            </Badge>
                            {linkedProj ? (
                              <Badge variant="amber" mono>
                                {linkedProj.title}
                              </Badge>
                            ) : (
                              <Badge variant="slate" mono>
                                Wspólny Bank
                              </Badge>
                            )}
                            {(previewInfo?.kind === 'model3d' || previewInfo?.kind === 'model3d_fbx') && (
                              <Badge variant="emerald" mono>
                                MODEL 3D
                              </Badge>
                            )}
                          </div>
                          <h3 className="truncate text-sm font-bold text-white" title={asset.name}>
                            {asset.name}
                          </h3>
                          {asset.description && (
                            <p className="line-clamp-2 text-xs text-slate-400 leading-relaxed">
                              {asset.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
                            <span>{uploader?.displayName ?? 'Twórca'}</span>
                            {asset.fileSizeBytes ? (
                              <>
                                <span>•</span>
                                <span>{formatBytesPL(asset.fileSizeBytes)}</span>
                              </>
                            ) : null}
                            {linkedTask && (
                              <>
                                <span>•</span>
                                <span className="truncate text-amber-300">
                                  Task: {linkedTask.title}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3">
                          {canModify ? (
                            <select
                              value={asset.status}
                              onChange={(e) =>
                                editAsset(asset.id, { status: e.target.value as AssetStatus })
                              }
                              className="rounded-lg border border-slate-700 bg-[#0b0e14] px-2 py-1 font-mono text-[11px] text-white focus:border-[var(--cl-accent)] focus:outline-none"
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

                          <div className="flex items-center gap-1">
                            {previewInfo && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setPreviewAsset(asset)}
                                title="Podgląd"
                              >
                                <Eye className="h-3.5 w-3.5" />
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
                                <Button variant="ghost" size="sm" title="Otwórz w nowej karcie">
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Button>
                              </a>
                            )}
                            {canModify && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeletingAsset(asset)}
                                className="text-slate-500 hover:text-red-400"
                                title="Usuń wpis"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                }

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
                          {linkedProj ? (
                            <Badge variant="amber" mono>
                              {linkedProj.title}
                            </Badge>
                          ) : (
                            <Badge variant="slate" mono>
                              Wspólny Bank
                            </Badge>
                          )}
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
                      <button
                        type="button"
                        onClick={() =>
                          user && void toggleAssetFavorite(asset.id, user.uid, isFav)
                        }
                        disabled={!user}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 font-mono text-[11px] transition-colors ${
                          isFav
                            ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                            : 'border-slate-700 bg-[#0b0e14] text-slate-400 hover:text-white'
                        }`}
                        title={isFav ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-rose-400 text-rose-400' : ''}`} />
                        {favCount > 0 && <span>{favCount}</span>}
                      </button>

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
                          onClick={() => setDeletingAsset(asset)}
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
        closeOnBackdrop={false}
        title="Dodaj asset do Magazynu"
        subtitle="Możesz wrzucić zasób do Wspólnego Banku (bez projektu) albo przypisać go do konkretnego projektu i zadania."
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
              <label className="mb-1 block text-xs font-medium text-slate-300">Projekt</label>
              <select
                value={formProjectId}
                onChange={(e) => {
                  setFormProjectId(e.target.value);
                  setFormTaskId('');
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                <option value={GLOBAL_BANK_PROJECT_ID}>Wspólny Bank (bez projektu)</option>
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
                maxLength={160}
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
                maxLength={30}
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
              maxLength={800}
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
        {previewAsset && (() => {
          const previewInfo = getAssetPreviewSource(previewAsset);
          if (!previewInfo) return null;
          return (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0b0e14]">
                {previewInfo.kind === 'model3d' ? (
                  <ModelPreview3D src={previewInfo.src} alt={previewInfo.label} />
                ) : previewInfo.kind === 'model3d_fbx' ? (
                  <FbxPreview3D src={previewInfo.src} fileName={previewInfo.label} />
                ) : previewInfo.kind === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewInfo.src}
                    alt={previewInfo.label}
                    className="mx-auto max-h-[65vh] w-full object-contain"
                  />
                ) : previewInfo.kind === 'audio' ? (
                  <div className="flex flex-col items-center gap-4 p-8">
                    <FileAudio className="h-12 w-12 text-amber-400" />
                    <p className="font-mono text-xs text-slate-300">{previewInfo.label}</p>
                    <audio controls autoPlay src={previewInfo.src} className="w-full max-w-lg" />
                  </div>
                ) : previewInfo.kind === 'video' ? (
                  <video
                    controls
                    autoPlay
                    src={previewInfo.src}
                    className="max-h-[65vh] w-full"
                  />
                ) : previewInfo.driveDocId ? (
                  <iframe
                    src={`https://drive.google.com/file/d/${encodeURIComponent(previewInfo.driveDocId)}/preview`}
                    className="h-[60vh] w-full border-0"
                    allow="autoplay"
                    title={previewInfo.label}
                  />
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-slate-400">
                  {previewInfo.label}
                </span>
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

      <ConfirmModal
        open={Boolean(deletingAsset)}
        title="Usunąć wpis assetu?"
        description={`Czy na pewno chcesz usunąć „${deletingAsset?.name ?? ''}” z rejestru Magazynu Assetów?`}
        confirmLabel="Usuń wpis"
        variant="danger"
        onConfirm={async () => {
          if (deletingAsset) await removeAsset(deletingAsset.id);
        }}
        onClose={() => setDeletingAsset(null)}
      />
    </div>
  );
}
