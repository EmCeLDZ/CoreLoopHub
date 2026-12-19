import { NextResponse } from 'next/server';
import {
  ALLOWED_ASSET_EXTENSIONS,
  MAX_DIRECT_UPLOAD_BYTES,
  isDriveServerConfigured,
} from '@/lib/googleDriveServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    configured: isDriveServerConfigured(),
    maxFileSizeMb: Math.round(MAX_DIRECT_UPLOAD_BYTES / (1024 * 1024)),
    allowedExtensions: ALLOWED_ASSET_EXTENSIONS,
  });
}
