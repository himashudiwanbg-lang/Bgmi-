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
   * Validate file against security constraints
   */
  private static validateFile(file: File, allowedMimes: string[], allowedExts: string[], maxBytes: number): void {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();

    // Dangerous extension check
    if (DISALLOWED_DANGEROUS_EXTS.includes(ext)) {
      throw new Error(`Security violation: Executable or script files (${ext}) are strictly prohibited.`);
    }

    // Size check
    if (file.size > maxBytes) {
      const maxMb = maxBytes / (1024 * 1024);
      throw new Error(`File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds maximum allowed limit of ${maxMb} MB.`);
    }

    // MIME type check
    if (!allowedMimes.includes(file.type)) {
      throw new Error(`Invalid MIME type '${file.type}'. Allowed formats: ${allowedMimes.join(', ')}`);
    }

    // Extension check
    if (!allowedExts.includes(ext)) {
      throw new Error(`Invalid file extension '${ext}'. Allowed extensions: ${allowedExts.join(', ')}`);
    }
  }

  /**
   * Upload listing screenshot to 'listing-images' bucket
   */
  static async uploadListingImage(file: File, userId: string): Promise<UploadResult> {
    this.validateFile(file, ALLOWED_IMAGE_MIMES, ALLOWED_IMAGE_EXTS, MAX_IMAGE_SIZE_BYTES);

    const supabase = getSupabase();
    if (!supabase) {
      // Return local object URL for preview mode
      const localUrl = URL.createObjectURL(file);
      return {
        url: localUrl,
        path: `mock/${userId}/${file.name}`,
        isMock: true,
      };
    }

    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${userId}/${Date.now()}_${sanitizedName}`;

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
   * Upload user avatar to 'profile-images' bucket
   */
  static async uploadProfileAvatar(file: File, userId: string): Promise<UploadResult> {
    this.validateFile(file, ALLOWED_IMAGE_MIMES, ALLOWED_IMAGE_EXTS, 2 * 1024 * 1024);

    const supabase = getSupabase();
    if (!supabase) {
      const localUrl = URL.createObjectURL(file);
      return {
        url: localUrl,
        path: `mock/${userId}/${file.name}`,
        isMock: true,
      };
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${userId}/avatar.${ext}`;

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
   * Upload private verification document to 'verification-documents' bucket
   */
  static async uploadVerificationDocument(file: File, userId: string): Promise<UploadResult> {
    this.validateFile(file, ALLOWED_DOC_MIMES, ALLOWED_DOC_EXTS, MAX_DOC_SIZE_BYTES);

    const supabase = getSupabase();
    if (!supabase) {
      return {
        url: 'private://verification-docs/preview-only',
        path: `mock/${userId}/${file.name}`,
        isMock: true,
      };
    }

    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${userId}/${Date.now()}_${sanitizedName}`;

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
