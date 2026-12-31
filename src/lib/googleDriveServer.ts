export const MAX_DIRECT_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB (resumable direct upload)
export const DAILY_MAX_FILES_PER_USER = 30;
export const DAILY_MAX_BYTES_PER_USER = 10 * 1024 * 1024 * 1024; // 10 GB / 24h

interface UploadQuotaEntry {
  timestamps: number[];
  bytesLog: Array<{ ts: number; bytes: number }>;
}

const uploadQuotaMap = new Map<string, UploadQuotaEntry>();

export function checkAndRecordDailyQuota(
  uid: string,
  fileSizeBytes: number
): { allowed: boolean; error?: string } {
  const now = Date.now();
  const windowMs = 24 * 60 * 60 * 1000;
  const entry = uploadQuotaMap.get(uid) ?? { timestamps: [], bytesLog: [] };

  entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs);
  entry.bytesLog = entry.bytesLog.filter((item) => now - item.ts < windowMs);

  const usedBytes = entry.bytesLog.reduce((sum, item) => sum + item.bytes, 0);

  if (entry.timestamps.length >= DAILY_MAX_FILES_PER_USER) {
    return {
      allowed: false,
      error: `Osiągnięto dzienny limit ${DAILY_MAX_FILES_PER_USER} plików na konto. Spróbuj ponownie jutro lub użyj trybu linku.`,
    };
  }
  if (usedBytes + fileSizeBytes > DAILY_MAX_BYTES_PER_USER) {
    return {
      allowed: false,
      error: 'Osiągnięto dzienny limit transferu (10 GB / 24h) na konto. Użyj trybu linku.',
    };
  }

  entry.timestamps.push(now);
  entry.bytesLog.push({ ts: now, bytes: fileSizeBytes });
  uploadQuotaMap.set(uid, entry);
  return { allowed: true };
}

export const ALLOWED_ASSET_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.psd',
  '.aseprite',
  '.fbx',
  '.obj',
  '.glb',
  '.gltf',
  '.blend',
  '.wav',
  '.mp3',
  '.ogg',
  '.flac',
  '.m4a',
  '.webma',
  '.zip',
  '.7z',
  '.pdf',
  '.txt',
  '.md',
  '.json',
  '.mp4',
  '.webm',
  '.tga',
  '.exr',
  '.hdr',
  '.dds',
  '.ktx2',
  '.mtl',
  '.usdz',
  '.rar',
  '.unitypackage',
  '.uasset',
  '.tres',
  '.tscn',
] as const;

export function getDriveConfig() {
  return {
    clientId: process.env.GOOGLE_DRIVE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_DRIVE_CLIENT_SECRET ?? '',
    refreshToken: process.env.GOOGLE_DRIVE_REFRESH_TOKEN ?? '',
    rootFolderId: process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID ?? '',
  };
}

export function isDriveServerConfigured(): boolean {
  const cfg = getDriveConfig();
  return Boolean(
    cfg.clientId && cfg.clientSecret && cfg.refreshToken && cfg.rootFolderId
  );
}

export function isAllowedAssetFilename(filename: string): boolean {
  const lower = filename.toLowerCase().trim();
  return ALLOWED_ASSET_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function sanitizeDriveSegment(name: string): string {
  return (
    name
      .replace(/[^a-zA-Z0-9._\- ]+/g, '_')
      .replace(/_+/g, '_')
      .trim()
      .slice(0, 80) || 'asset'
  );
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email: string } | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey || !idToken) return null;

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      cache: 'no-store',
    }
  );
  if (!res.ok) return null;

  const data = (await res.json()) as {
    users?: Array<{ localId?: string; email?: string }>;
  };
  const user = data.users?.[0];
  if (!user?.localId) return null;
  return { uid: user.localId, email: user.email ?? '' };
}

export async function getDriveAccessToken(): Promise<string> {
  const cfg = getDriveConfig();
  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    refresh_token: cfg.refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Nie udało się odświeżyć tokenu Google Drive: ${errText}`);
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Brak access_token w odpowiedzi OAuth2 Google.');
  }
  return data.access_token;
}

export async function ensureDriveSubfolder(
  accessToken: string,
  parentId: string,
  folderName: string
): Promise<string> {
  const safeName = sanitizeDriveSegment(folderName);
  const query = `mimeType='application/vnd.google-apps.folder' and name='${safeName}' and '${parentId}' in parents and trashed=false`;

  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );

  if (searchRes.ok) {
    const searchData = (await searchRes.json()) as {
      files?: Array<{ id: string; name: string }>;
    };
    if (searchData.files?.[0]?.id) {
      return searchData.files[0].id;
    }
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: safeName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Nie udało się utworzyć folderu na Dysku Google: ${errText}`);
  }

  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function ensureUserDriveSubfolder(
  accessToken: string,
  parentId: string,
  ownerUid: string,
  displayName: string
): Promise<string> {
  const safeBase = sanitizeDriveSegment(displayName) || 'autor';
  const safeUid = ownerUid.replace(/[^a-zA-Z0-9_-]/g, '');

  // 1. Sprawdź czy użytkownik ma już własny folder (dopasowanie po ukrytym ownerUid)
  const byOwnerQuery = `mimeType='application/vnd.google-apps.folder' and '${parentId}' in parents and trashed=false and appProperties has { key='ownerUid' and value='${safeUid}' }`;
  const byOwnerRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(byOwnerQuery)}&fields=files(id,name)&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );
  if (byOwnerRes.ok) {
    const data = (await byOwnerRes.json()) as {
      files?: Array<{ id: string; name: string }>;
    };
    if (data.files?.[0]?.id) {
      return data.files[0].id;
    }
  }

  // 2. Sprawdź zajęte nazwy folderów w tej kategorii, aby uniknąć kolizji nicków
  const siblingsQuery = `mimeType='application/vnd.google-apps.folder' and '${parentId}' in parents and trashed=false`;
  const siblingsRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(siblingsQuery)}&fields=files(id,name)&pageSize=200`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );

  const takenNames = new Set<string>();
  if (siblingsRes.ok) {
    const siblingsData = (await siblingsRes.json()) as {
      files?: Array<{ id: string; name: string }>;
    };
    for (const f of siblingsData.files ?? []) {
      takenNames.add(f.name.toLowerCase());
    }
  }

  let finalName = safeBase;
  let counter = 2;
  while (takenNames.has(finalName.toLowerCase())) {
    finalName = `${safeBase}_${counter}`;
    counter += 1;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: finalName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
      appProperties: { ownerUid: safeUid },
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Nie udało się utworzyć folderu autora na Dysku Google: ${errText}`);
  }

  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function uploadBufferToDrive(params: {
  accessToken: string;
  folderId: string;
  fileName: string;
  mimeType: string;
  buffer: Uint8Array;
}): Promise<{
  driveFileId: string;
  fileUrl: string;
  name: string;
  mimeType: string;
  fileSizeBytes: number;
}> {
  const { accessToken, folderId, fileName, mimeType, buffer } = params;
  const safeFileName = sanitizeDriveSegment(fileName);
  const boundary = `coreloop_boundary_${Date.now().toString(36)}`;

  const metadata = JSON.stringify({
    name: safeFileName,
    parents: [folderId],
  });

  const encoder = new TextEncoder();
  const part1 = encoder.encode(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${mimeType || 'application/octet-stream'}\r\n\r\n`
  );
  const part3 = encoder.encode(`\r\n--${boundary}--`);

  const multipartBody = new Uint8Array(
    part1.byteLength + buffer.byteLength + part3.byteLength
  );
  multipartBody.set(part1, 0);
  multipartBody.set(buffer, part1.byteLength);
  multipartBody.set(part3, part1.byteLength + buffer.byteLength);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,mimeType,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Upload na Dysk Google nie powiódł się: ${errText}`);
  }

  const uploaded = (await uploadRes.json()) as {
    id: string;
    name: string;
    webViewLink?: string;
    mimeType?: string;
    size?: string;
  };

  // Udostępnienie wyłącznie do odczytu po linku, aby członkowie zespołu mogli pobierać assety
  await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(uploaded.id)}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    }
  );

  return {
    driveFileId: uploaded.id,
    fileUrl:
      uploaded.webViewLink ||
      `https://drive.google.com/file/d/${uploaded.id}/view`,
    name: uploaded.name || safeFileName,
    mimeType: uploaded.mimeType || mimeType || 'application/octet-stream',
    fileSizeBytes: uploaded.size ? Number(uploaded.size) : buffer.byteLength,
  };
}

export async function initResumableDriveUpload(params: {
  accessToken: string;
  folderId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  origin?: string | null;
}): Promise<string> {
  const { accessToken, folderId, fileName, mimeType, fileSize, origin } = params;
  const safeFileName = sanitizeDriveSegment(fileName);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': mimeType || 'application/octet-stream',
    'X-Upload-Content-Length': String(fileSize),
  };
  if (origin) {
    headers.Origin = origin;
  }

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink,mimeType,size',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: safeFileName,
        parents: [folderId],
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Nie udało się rozpocząć sesji uploadu Google Drive: ${errText}`);
  }

  const uploadUrl = res.headers.get('location');
  if (!uploadUrl) {
    throw new Error('Brak nagłówka Location (uploadUrl) w odpowiedzi Google Drive.');
  }
  return uploadUrl;
}

export async function shareDriveFolderReadOnly(
  accessToken: string,
  folderId: string
): Promise<string> {
  await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    }
  );
  return `https://drive.google.com/drive/folders/${folderId}`;
}

export async function finalizeDriveFilePermissions(
  accessToken: string,
  driveFileId: string
): Promise<{
  driveFileId: string;
  fileUrl: string;
  name: string;
  mimeType: string;
  fileSizeBytes: number;
}> {
  await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}/permissions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    }
  );

  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?fields=id,name,webViewLink,mimeType,size`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );

  if (!metaRes.ok) {
    throw new Error('Nie udało się pobrać metadanych wysłanego pliku z Dysku Google.');
  }

  const meta = (await metaRes.json()) as {
    id: string;
    name: string;
    webViewLink?: string;
    mimeType?: string;
    size?: string;
  };

  return {
    driveFileId: meta.id,
    fileUrl: meta.webViewLink || `https://drive.google.com/file/d/${meta.id}/view`,
    name: meta.name,
    mimeType: meta.mimeType || 'application/octet-stream',
    fileSizeBytes: meta.size ? Number(meta.size) : 0,
  };
}
