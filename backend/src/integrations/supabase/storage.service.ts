import { getSupabaseClient } from './supabase-client.js';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

export interface UploadFileOptions {
  bucket?: string;
  path: string;
  fileBuffer: Buffer;
  contentType: string;
}

export class StorageService {
  public employeeBucket = env.SUPABASE_EMPLOYEE_BUCKET || 'employee-photos';
  public violationsBucket = env.SUPABASE_VIOLATIONS_BUCKET || 'violation-snapshots';

  async uploadFile(options: UploadFileOptions): Promise<string> {
    const supabase = getSupabaseClient();
    const primaryBucket = options.bucket || this.determineBucket(options.path);

    // Support flexible bucket naming across Supabase setups
    const candidateBuckets = [primaryBucket];
    if (primaryBucket === this.employeeBucket) {
      for (const b of ['employee-photos', 'employees', 'employee', 'employee_photos']) {
        if (!candidateBuckets.includes(b)) candidateBuckets.push(b);
      }
    } else {
      for (const b of ['violation-snapshots', 'violations', 'violation', 'violation_snapshots']) {
        if (!candidateBuckets.includes(b)) candidateBuckets.push(b);
      }
    }

    let lastError: any = null;
    for (const b of candidateBuckets) {
      const { data, error } = await supabase.storage
        .from(b)
        .upload(options.path, options.fileBuffer, {
          contentType: options.contentType,
          upsert: true,
        });

      if (!error && data) {
        if (b !== primaryBucket) {
          if (primaryBucket === this.employeeBucket) this.employeeBucket = b;
          else this.violationsBucket = b;
        }
        return data.path;
      }
      lastError = error;
    }

    logger.error({ error: lastError, path: options.path, candidateBuckets }, 'Failed to upload file to Supabase Storage');
    throw new Error(`Storage upload failed: ${lastError?.message || 'Bucket not found'}`);
  }

  getPublicUrl(path: string, bucket?: string): string {
    const supabase = getSupabaseClient();
    const targetBucket = bucket || this.determineBucket(path);
    const { data } = supabase.storage.from(targetBucket).getPublicUrl(path);
    return data.publicUrl;
  }

  async deleteFile(path: string, bucket?: string): Promise<void> {
    const supabase = getSupabaseClient();
    const targetBucket = bucket || this.determineBucket(path);
    const { error } = await supabase.storage.from(targetBucket).remove([path]);

    if (error) {
      logger.error({ error, path, targetBucket }, 'Failed to delete file from Supabase Storage');
      throw new Error(`Storage delete failed: ${error.message}`);
    }
  }

  getEmployeePhotoPath(employeeId: string, filename: string): string {
    return `${employeeId}/${filename}`;
  }

  getViolationSnapshotPath(violationId: string, timestamp: Date = new Date()): string {
    const year = timestamp.getFullYear();
    const month = String(timestamp.getMonth() + 1).padStart(2, '0');
    return `${year}/${month}/${violationId}.jpg`;
  }

  private determineBucket(path: string): string {
    if (path.toLowerCase().includes('violation')) {
      return this.violationsBucket;
    }
    return this.employeeBucket;
  }
}

export const storageService = new StorageService();
