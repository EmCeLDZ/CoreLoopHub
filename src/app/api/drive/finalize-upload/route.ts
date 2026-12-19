import { NextResponse } from 'next/server';
import {
  finalizeDriveFilePermissions,
  getDriveAccessToken,
  isDriveServerConfigured,
  verifyFirebaseIdToken,
} from '@/lib/googleDriveServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isDriveServerConfigured()) {
    return NextResponse.json(
      { error: 'Integracja Google Drive nie jest skonfigurowana.' },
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

  try {
    const body = (await request.json()) as { driveFileId?: string };
    const driveFileId = String(body.driveFileId ?? '').trim();
    if (!driveFileId || !/^[a-zA-Z0-9_-]{10,120}$/.test(driveFileId)) {
      return NextResponse.json(
        { error: 'Nieprawidłowy identyfikator pliku Google Drive.' },
        { status: 400 }
      );
    }

    const accessToken = await getDriveAccessToken();
    const result = await finalizeDriveFilePermissions(accessToken, driveFileId);
    return NextResponse.json(result);
  } catch (err) {
    console.error('Błąd finalizacji pliku Google Drive:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Nie udało się sfinalizować uprawnień pliku.',
      },
      { status: 500 }
    );
  }
}
