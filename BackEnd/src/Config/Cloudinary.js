// Image uploads: Cloudinary when its keys are in .env, otherwise saved in BackEnd/uploads (fine for local development).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };

const hasCloudinary = () =>
  process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;

export async function saveImage(file, folder = 'wander-bangladesh') {
  if (hasCloudinary()) {
    const { v2: cloudinary } = await import('cloudinary');
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await new Promise((resolve, reject) =>
      cloudinary.uploader.upload_stream({ folder, resource_type: 'image' }, (err, res) => (err ? reject(err) : resolve(res))).end(file.buffer)
    );
    return { url: result.secure_url, storage: 'cloudinary' };
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${EXT[file.mimetype] || 'jpg'}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `/api/uploads/${name}`, storage: 'local' };
}

export const ALLOWED_IMAGE_TYPES = Object.keys(EXT);
