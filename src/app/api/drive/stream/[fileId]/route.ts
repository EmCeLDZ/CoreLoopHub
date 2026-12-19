import { NextResponse } from 'next/server';
import { getDriveAccessToken, isDriveServerConfigured } from '@/lib/googleDriveServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: { fileId: string } }
) {
  if (!isDriveServerConfigured()) {
    return NextResponse.json({ error: 'Drive not configured' }, { status: 503 });
  }

  const fileId = String(context.params?.fileId ?? '').trim();
  if (!fileId || !/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
    return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
  }

  try {
    const accessToken = await getDriveAccessToken();
    const range = request.headers.get('range');
    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
    };
    if (range) {
      headers.Range = range;
    }

    const driveRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      { headers, cache: 'no-store' }
    );

    if (!driveRes.ok && driveRes.status !== 206) {
      return NextResponse.json(
        { error: 'Nie udało się pobrać podglądu pliku z Dysku Google.' },
        { status: driveRes.status }
      );
    }

    const respHeaders = new Headers();
    const contentType = driveRes.headers.get('content-type');
    const contentLength = driveRes.headers.get('content-length');
    const contentRange = driveRes.headers.get('content-range');
    const acceptRanges = driveRes.headers.get('accept-ranges');

    if (contentType) respHeaders.set('Content-Type', contentType);
    if (contentLength) respHeaders.set('Content-Length', contentLength);
    if (contentRange) respHeaders.set('Content-Range', contentRange);
    if (acceptRanges) respHeaders.set('Accept-Ranges', acceptRanges);
    respHeaders.set('Cache-Control', 'private, max-age=300');

    return new NextResponse(driveRes.body, {
      status: driveRes.status,
      headers: respHeaders,
    });
  } catch (err) {
    console.error('Drive stream error:', err);
    return NextResponse.json({ error: 'Stream failed' }, { status: 500 });
  }
}
