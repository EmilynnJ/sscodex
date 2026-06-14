import multer from 'multer';
import { cloudinary } from './cloudinary';
import { env, isProduction } from '../config/env';

export const readerImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      callback(new Error('Reader image must be jpeg, png, or webp'));
      return;
    }
    callback(null, true);
  }
});

export async function uploadReaderImage(file?: Express.Multer.File) {
  if (!file) return undefined;
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    if (isProduction) throw new Error('Cloudinary credentials are required in production');
    return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
  }

  return new Promise<string>((resolve, reject) => {
    const upload = cloudinary.uploader.upload_stream(
      {
        folder: 'soulseer/readers',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 900, height: 900, crop: 'fill', gravity: 'face' }]
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          reject(error ?? new Error('Cloudinary upload failed'));
          return;
        }
        resolve(result.secure_url);
      }
    );
    upload.end(file.buffer);
  });
}
