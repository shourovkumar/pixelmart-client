import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const MAX_FILE_SIZE = 45 * 1024 * 1024;

export interface SignedUploadDetails {
  bucket: string;
  storageKey: string;
  token: string;
  originalName: string;
  contentType: string;
  sizeBytes: number;
}

interface UploadOptions {
  file: File;
  signedDetails: SignedUploadDetails;
}

function getSupabaseClient() {
  if (!SUPABASE_URL) {
    throw new Error('Supabase Project URL is not configured.');
  }

  if (!SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('Supabase Publishable Key is not configured.');
  }

  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

export async function uploadFileSigned({
  file,
  signedDetails,
}: UploadOptions): Promise<void> {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Maximum product file size is 45 MB.');
  }

  if (file.size !== signedDetails.sizeBytes) {
    throw new Error(
      'File size does not match the signed upload request.',
    );
  }

  if (file.name !== signedDetails.originalName) {
    throw new Error(
      'File name does not match the signed upload request.',
    );
  }

  const contentType = file.type || 'application/octet-stream';

  if (contentType !== signedDetails.contentType) {
    throw new Error(
      'File content type does not match the signed upload request.',
    );
  }

  const supabase = getSupabaseClient();

  const { data, error } = await supabase.storage
    .from(signedDetails.bucket)
    .uploadToSignedUrl(
      signedDetails.storageKey,
      signedDetails.token,
      file,
      {
        cacheControl: '3600',
        contentType,
      },
    );

  if (error) {
    throw new Error(`Product file upload failed: ${error.message}`);
  }

  if (data.path !== signedDetails.storageKey) {
    throw new Error(
      'Uploaded file path does not match the signed storage path.',
    );
  }
}
