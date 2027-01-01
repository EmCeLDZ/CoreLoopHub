import { NextResponse } from 'next/server';
import { getDriveAccessToken, isDriveServerConfigured } from '@/lib/googleDriveServer';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_STREAM_PREVIEW_BYTES = 120 * 1024 * 1024; // 120 MB limit podglądu przez proxy (w tym WAV 96kHz/24bit)

function inferAudioMimeFromName(name: string): string | null {
  const lower = name.toLowerCase();
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.flac')) return 'audio/flac';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  if (lower.endsWith('.webma')) return 'audio/webm';
  return null;
}

function isPreviewableMetadata(mimeType: string, name: string): boolean {
  const mt = mimeType.toLowerCase();
  const lowerName = name.toLowerCase();
  if (
    mt.startsWith('image/') ||
    mt.startsWith('audio/') ||
    mt.startsWith('video/') ||
    mt.startsWith('model/') ||
    mt.startsWith('text/') ||
    mt === 'application/pdf'
  ) {
    return true;
  }
  if (
    (mt === 'application/octet-stream' || mt === 'application/binary' || !mt) &&
    /\.(glb|gltf|fbx|obj|wav|mp3|ogg|flac|m4a|webma)$/.test(lowerName)
  ) {
    return true;
  }
  return false;
}

function isAllowedReferer(request: Request): boolean {
  const referer = request.headers.get('referer');
  if (!referer) return true;
  try {
    const refHost = new URL(referer).host.toLowerCase();
    if (refHost.startsWith('localhost:') || refHost.startsWith('127.0.0.1:')) {
      return true;
    }

    const allowedHosts = new Set<string>();
    const hostHeader = request.headers.get('host')?.toLowerCase().trim();
    if (hostHeader) allowedHosts.add(hostHeader);

    const fwdHost = request.headers.get('x-forwarded-host');
    if (fwdHost) {
      const firstFwd = fwdHost.split(',')[0]?.toLowerCase().trim();
      if (firstFwd) allowedHosts.add(firstFwd);
    }

    try {
      const urlHost = new URL(request.url).host.toLowerCase();
      if (urlHost) allowedHosts.add(urlHost);
    } catch {
      // ignore invalid request.url
    }

    if (allowedHosts.size === 0) return true;
    return allowedHosts.has(refHost);
  } catch {
    return false;
  }
}

export async function GET(
  request: Request,
  context: { params: { fileId: string } }
) {
  if (!isDriveServerConfigured()) {
    return NextResponse.json({ error: 'Drive not configured' }, { status: 503 });
  }

  if (!isAllowedReferer(request)) {
    return NextResponse.json({ error: 'Forbidden referer' }, { status: 403 });
  }

  const rl = checkRateLimit('drive-stream', getClientIp(request), 90, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Zbyt wiele żądań podglądu. Odczekaj chwilę.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const fileId = String(context.params?.fileId ?? '').trim();
  if (!fileId || !/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
    return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
  }

  try {
    const accessToken = await getDriveAccessToken();

    // Najpierw sprawdzamy metadane pliku, aby nie drenować transferu na ogromnych plikach
    const metaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=size,mimeType,name`,
      { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' }
    );
    if (!metaRes.ok) {
      return NextResponse.json(
        { error: 'Nie udało się odczytać metadanych pliku.' },
        { status: metaRes.status }
      );
    }
    const meta = (await metaRes.json()) as {
      size?: string;
      mimeType?: string;
      name?: string;
    };
    const fileSize = Number(meta.size ?? 0);
    if (fileSize > MAX_STREAM_PREVIEW_BYTES) {
      return NextResponse.json(
        { error: 'Plik jest zbyt duży na podgląd w przeglądarce (limit 120 MB). Otwórz na Dysku Google.' },
        { status: 413 }
      );
    }
    if (!isPreviewableMetadata(meta.mimeType ?? '', meta.name ?? '')) {
      return NextResponse.json(
        { error: 'Ten typ pliku nie obsługuje podglądu strumieniowego.' },
        { status: 415 }
      );
    }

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
    const rawContentType = driveRes.headers.get('content-type') || meta.mimeType || '';
    const inferredAudio = inferAudioMimeFromName(meta.name ?? '');
    const contentType =
      inferredAudio &&
      (!rawContentType ||
        rawContentType === 'application/octet-stream' ||
        rawContentType === 'audio/x-wav' ||
        rawContentType === 'audio/vnd.wave')
        ? inferredAudio
        : rawContentType;
    const contentLength = driveRes.headers.get('content-length');
    const contentRange = driveRes.headers.get('content-range');
    const acceptRanges = driveRes.headers.get('accept-ranges') || 'bytes';

    if (contentType) respHeaders.set('Content-Type', contentType);
    if (contentLength) respHeaders.set('Content-Length', contentLength);
    if (contentRange) respHeaders.set('Content-Range', contentRange);
    if (acceptRanges) respHeaders.set('Accept-Ranges', acceptRanges);
    respHeaders.set('Cache-Control', 'public, max-age=3600');

    return new NextResponse(driveRes.body, {
      status: driveRes.status,
      headers: respHeaders,
    });
  } catch (err) {
    console.error('Drive stream error:', err);
    return NextResponse.json({ error: 'Stream failed' }, { status: 500 });
  }
}
