import { getSupabase } from '../lib/supabase.ts';

export interface UploadResult {
  url: string;
  path: string;
  error?: string;
  isMock?: boolean;
}

const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_DOC_MIMES = ['image/jpeg', 'image/png', 'application/pdf'];
const ALLOWED_DOC_EXTS = ['.jpg', '.jpeg', '.png', '.pdf'];
const MAX_DOC_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const DISALLOWED_DANGEROUS_EXTS = ['.exe', '.sh', '.bat', '.cmd', '.js', '.ts', '.html', '.php', '.py', '.rb'];

export class SupabaseStorageService {
  /**
   * Validate file against security constraints (MIME, extension, size, double-extensions, and magic bytes)
   */
  private static async validateFile(
    file: File,
    allowedMimes: string[],
    allowedExts: string[],
    maxBytes: number,
    requireImageMagicBytes = false
  ): Promise<void> {
    const lowerName = file.name.toLowerCase();
    const parts = lowerName.split('.');
    const ext = '.' + (parts.pop() || '');

    // Block path traversal, null bytes, or hidden executable double-extensions (e.g. payload.php.jpg)
    if (lowerName.includes('..') || lowerName.includes('\0') || lowerName.includes('/') || lowerName.includes('\\')) {
      throw new Error('Security violation: Invalid characters detected in filename.');
    }
    for (const segment of parts.slice(1)) {
      if (DISALLOWED_DANGEROUS_EXTS.includes('.' + segment)) {
        throw new Error(`Security violation: Executable or script segment (.${segment}) is strictly prohibited.`);
      }
    }

    // Dangerous extension check
    if (DISALLOWED_DANGEROUS_EXTS.includes(ext)) {
      throw new Error(`Security violation: Executable or script files (${ext}) are strictly prohibited.`);
    }

    // Size check
    if (file.size === 0) {
      throw new Error('Uploaded file is empty.');
    }
    if (file.size > maxBytes) {
      const maxMb = maxBytes / (1024 * 1024);
      throw new Error(`File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds maximum allowed limit of ${maxMb} MB.`);
    }

    // MIME type check
    if (!allowedMimes.includes(file.type)) {
      throw new Error(`Invalid MIME type '${file.type || 'unknown'}'. Allowed formats: ${allowedMimes.join(', ')}`);
    }

    // Extension check
    if (!allowedExts.includes(ext)) {
      throw new Error(`Invalid file extension '${ext}'. Allowed extensions: ${allowedExts.join(', ')}`);
    }

    // Binary magic-byte header verification for image uploads
    if (requireImageMagicBytes && typeof file.slice === 'function') {
      const headerBuf = await file.slice(0, 12).arrayBuffer();
      const bytes = new Uint8Array(headerBuf);
      const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const isPng =
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47;
      const isWebp =
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50;

      if (!isJpeg && !isPng && !isWebp) {
        throw new Error('Security violation: File binary signature does not match a valid JPEG, PNG, or WEBP image.');
      }
    }
  }

  /**
   * Upload listing screenshot to 'listing-images' bucket inside user-specific folder
   */
  static async uploadListingImage(file: File, userId: string): Promise<UploadResult> {
    await this.validateFile(file, ALLOWED_IMAGE_MIMES, ALLOWED_IMAGE_EXTS, MAX_IMAGE_SIZE_BYTES, true);

    const safeUserId = (userId || 'anonymous').replace(/[^a-zA-Z0-9_-]/g, '');
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

    const supabase = getSupabase();
    if (!supabase) {
      // Return local object URL for offline preview mode
      const localUrl = URL.createObjectURL(file);
      return {
        url: localUrl,
        path: `${safeUserId}/${Date.now()}_${sanitizedName}`,
        isMock: true,
      };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const folderOwner = sessionData.session?.user?.id;
    if (!folderOwner) {
      throw new Error('Please sign in with your Supabase account before uploading listing screenshots.');
    }
    const path = `${folderOwner}/${Date.now()}_${sanitizedName}`;

    const { data, error } = await supabase.storage
      .from('listing-images')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw error;
    }

    const { data: publicData } = supabase.storage
      .from('listing-images')
      .getPublicUrl(data.path);

    return {
      url: publicData.publicUrl,
      path: data.path,
      isMock: false,
    };
  }

  /**
   * Upload user avatar to 'profile-images' bucket inside authenticated user folder
   */
  static async uploadProfileAvatar(file: File, userId: string): Promise<UploadResult> {
    await this.validateFile(file, ALLOWED_IMAGE_MIMES, ALLOWED_IMAGE_EXTS, 2 * 1024 * 1024, true);

    const safeUserId = (userId || 'anonymous').replace(/[^a-zA-Z0-9_-]/g, '');
    const supabase = getSupabase();
    if (!supabase) {
      const localUrl = URL.createObjectURL(file);
      return {
        url: localUrl,
        path: `mock/${safeUserId}/${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
        isMock: true,
      };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const folderOwner = sessionData.session?.user?.id;
    if (!folderOwner) {
      throw new Error('Please sign in with your Supabase account before uploading a profile avatar.');
    }

    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${folderOwner}/avatar.${ext}`;

    const { data, error } = await supabase.storage
      .from('profile-images')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (error) throw error;

    const { data: publicData } = supabase.storage
      .from('profile-images')
      .getPublicUrl(data.path);

    return {
      url: publicData.publicUrl,
      path: data.path,
      isMock: false,
    };
  }

  /**
   * Upload private verification document to 'verification-documents' bucket inside authenticated user folder
   */
  static async uploadVerificationDocument(file: File, userId: string): Promise<UploadResult> {
    await this.validateFile(file, ALLOWED_DOC_MIMES, ALLOWED_DOC_EXTS, MAX_DOC_SIZE_BYTES);

    const safeUserId = (userId || 'anonymous').replace(/[^a-zA-Z0-9_-]/g, '');
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

    const supabase = getSupabase();
    if (!supabase) {
      return {
        url: 'private://verification-docs/preview-only',
        path: `mock/${safeUserId}/${sanitizedName}`,
        isMock: true,
      };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const folderOwner = sessionData.session?.user?.id;
    if (!folderOwner) {
      throw new Error('Please sign in with your Supabase account before uploading verification documents.');
    }

    const path = `${folderOwner}/${Date.now()}_${sanitizedName}`;

    const { data, error } = await supabase.storage
      .from('verification-documents')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) throw error;

    // Private bucket: Create signed URL with 1-hour expiry
    const { data: signedData, error: signError } = await supabase.storage
      .from('verification-documents')
      .createSignedUrl(data.path, 3600);

    if (signError) throw signError;

    return {
      url: signedData.signedUrl,
      path: data.path,
      isMock: false,
    };
  }
}
