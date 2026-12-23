import { NextResponse } from 'next/server';
import { ASSET_FOLDERS } from '@/types';
import {
  checkAndRecordDailyQuota,
  ensureDriveSubfolder,
  ensureUserDriveSubfolder,
  getDriveAccessToken,
  getDriveConfig,
  isAllowedAssetFilename,
  isDriveServerConfigured,
  sanitizeDriveSegment,
  uploadBufferToDrive,
  verifyFirebaseIdToken,
} from '@/lib/googleDriveServer';
import { checkRateLimit } from '@/lib/rateLimit';

const MAX_PROXY_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB limit dla starszego proxy RAM

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_FOLDER_IDS = new Set<string>(ASSET_FOLDERS.map((f) => f.id));

export async function POST(request: Request) {
  if (!isDriveServerConfigured()) {
    return NextResponse.json(
      {
        error: 'Bezpośrednie przesyłanie plików jest chwilowo niedostępne.',
      },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verifiedUser = await verifyFirebaseIdToken(token);
  if (!verifiedUser) {
    return NextResponse.json(
      { error: 'Wymagane zalogowanie kontem Google (nieprawidłowy token).' },
      { status: 401 }
    );
  }

  const rl = checkRateLimit('drive-upload', verifiedUser.uid, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Zbyt wiele prób przesyłania. Odczekaj chwilę.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const projectSlug = String(formData.get('projectSlug') ?? 'ogolne');
    const folderId = String(formData.get('folderId') ?? '');
    const rawUploader = String(formData.get('uploaderName') ?? '').trim();
    const emailPrefix = verifiedUser.email.split('@')[0] ?? '';
    const uploaderFolder = sanitizeDriveSegment(
      rawUploader || emailPrefix || `user_${verifiedUser.uid.slice(0, 6)}`
    );

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Brak pliku w żądaniu.' },
        { status: 400 }
      );
    }

    if (!VALID_FOLDER_IDS.has(folderId)) {
      return NextResponse.json(
        { error: 'Nieprawidłowy folder docelowy.' },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_PROXY_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error: 'Rozmiar pliku przekracza limit 25 MB dla tego endpointu. Użyj uploadu w paczkach (Resumable) lub dodaj link.',
        },
        { status: 413 }
      );
    }

    const quota = checkAndRecordDailyQuota(verifiedUser.uid, file.size);
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.error }, { status: 429 });
    }

    if (!isAllowedAssetFilename(file.name)) {
      return NextResponse.json(
        {
          error:
            'Niedozwolone rozszerzenie pliku. Akceptujemy pliki graficzne, 3D, audio, wideo, archiwa ZIP/7Z, PDF oraz pliki projektowe silnika.',
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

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

    const result = await uploadBufferToDrive({
      accessToken,
      folderId: userFolderId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      buffer,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error('Błąd uploadu na Dysk Google:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Wystąpił nieoczekiwany błąd podczas wysyłania pliku.',
      },
      { status: 500 }
    );
  }
}
