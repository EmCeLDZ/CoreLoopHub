import { NextResponse } from 'next/server';
import { ASSET_FOLDERS } from '@/types';
import {
  MAX_DIRECT_UPLOAD_BYTES,
  checkAndRecordDailyQuota,
  ensureDriveSubfolder,
  ensureUserDriveSubfolder,
  getDriveAccessToken,
  getDriveConfig,
  initResumableDriveUpload,
  isAllowedAssetFilename,
  isDriveServerConfigured,
  sanitizeDriveSegment,
  shareDriveFolderReadOnly,
  verifyFirebaseIdToken,
} from '@/lib/googleDriveServer';
import { checkRateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_FOLDER_IDS = new Set<string>(ASSET_FOLDERS.map((f) => f.id));

export async function POST(request: Request) {
  if (!isDriveServerConfigured()) {
    return NextResponse.json(
      {
        error:
          'Bezpośredni upload na Dysk Google nie jest jeszcze skonfigurowany na serwerze.',
      },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verifiedUser = await verifyFirebaseIdToken(token);
  if (!verifiedUser) {
    return NextResponse.json(
      { error: 'Wymagane zalogowanie kontem Google.' },
      { status: 401 }
    );
  }

  const rl = checkRateLimit('drive-init', verifiedUser.uid, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Zbyt wiele prób przesyłania. Odczekaj chwilę i spróbuj ponownie.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await request.json()) as {
      fileName?: string;
      mimeType?: string;
      fileSize?: number;
      projectSlug?: string;
      folderId?: string;
      uploaderName?: string;
      packName?: string;
    };

    const fileName = String(body.fileName ?? '').trim().slice(0, 180);
    const mimeType = String(body.mimeType ?? 'application/octet-stream').slice(0, 120);
    const fileSize = Number(body.fileSize ?? 0);
    const projectSlug = String(body.projectSlug ?? 'ogolne').slice(0, 80);
    const folderId = String(body.folderId ?? '').slice(0, 60);
    const rawPackName = String(body.packName ?? '').trim().slice(0, 100);
    const rawUploader = String(body.uploaderName ?? '').trim().slice(0, 80);
    const emailPrefix = verifiedUser.email.split('@')[0] ?? '';
    const uploaderFolder = sanitizeDriveSegment(
      rawUploader || emailPrefix || `user_${verifiedUser.uid.slice(0, 6)}`
    );

    if (!fileName || !isAllowedAssetFilename(fileName)) {
      return NextResponse.json(
        {
          error:
            'Niedozwolone rozszerzenie pliku. Akceptujemy pliki graficzne, 3D, audio, wideo, archiwa ZIP/7Z, PDF oraz pliki projektowe silnika.',
        },
        { status: 400 }
      );
    }

    if (!VALID_FOLDER_IDS.has(folderId)) {
      return NextResponse.json(
        { error: 'Nieprawidłowy folder docelowy.' },
        { status: 400 }
      );
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_DIRECT_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error: `Rozmiar pliku przekracza limit ${Math.round(MAX_DIRECT_UPLOAD_BYTES / (1024 * 1024 * 1024))} GB.`,
        },
        { status: 413 }
      );
    }

    const quota = checkAndRecordDailyQuota(verifiedUser.uid, fileSize);
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.error }, { status: 429 });
    }

    const cfg = getDriveConfig();
    const accessToken = await getDriveAccessToken();
    const projectFolderId = await ensureDriveSubfolder(
      accessToken,
      cfg.rootFolderId,
      sanitizeDriveSegment(projectSlug)
    );
    const categoryFolderId = await ensureDriveSubfolder(
      accessToken,
      projectFolderId,
      folderId
    );
    const userFolderId = await ensureUserDriveSubfolder(
      accessToken,
      categoryFolderId,
      verifiedUser.uid,
      uploaderFolder
    );

    let targetFolderId = userFolderId;
    let packFolderUrl: string | undefined;
    if (rawPackName) {
      targetFolderId = await ensureDriveSubfolder(
        accessToken,
        userFolderId,
        sanitizeDriveSegment(rawPackName)
      );
      packFolderUrl = await shareDriveFolderReadOnly(accessToken, targetFolderId);
    }

    const origin = request.headers.get('origin');
    const uploadUrl = await initResumableDriveUpload({
      accessToken,
      folderId: targetFolderId,
      fileName,
      mimeType,
      fileSize,
      origin,
    });

    return NextResponse.json({
      uploadUrl,
      ...(packFolderUrl ? { packFolderUrl } : {}),
    });
  } catch (err) {
    console.error('Błąd inicjacji uploadu resumable:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Nie udało się rozpocząć sesji wysyłania pliku.',
      },
      { status: 500 }
    );
  }
}
