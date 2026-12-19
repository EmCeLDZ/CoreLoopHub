import { NextResponse } from 'next/server';
import { ASSET_FOLDERS } from '@/types';
import {
  MAX_DIRECT_UPLOAD_BYTES,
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

    if (file.size <= 0 || file.size > MAX_DIRECT_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error: `Rozmiar pliku przekracza limit ${Math.round(MAX_DIRECT_UPLOAD_BYTES / (1024 * 1024))} MB dla bezpośredniego uploadu. Większe paczki wrzuć jako link z Dysku Google.`,
        },
        { status: 413 }
      );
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
