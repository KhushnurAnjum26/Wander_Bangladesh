import multer from 'multer';
import { ApiError } from '../../Utils/ApiResponse.js';
import { saveImage, ALLOWED_IMAGE_TYPES } from '../../Config/Cloudinary.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) =>
    ALLOWED_IMAGE_TYPES.includes(file.mimetype) ? cb(null, true) : cb(new ApiError(400, 'Only JPG, PNG, WebP, GIF or AVIF images are allowed')),
}).single('image');

// POST /api/admin/upload  (form field name: "image")
export const uploadImage = (req, res, next) =>
  upload(req, res, async (err) => {
    if (err) return next(err.status ? err : new ApiError(400, err.code === 'LIMIT_FILE_SIZE' ? 'Image must be smaller than 5 MB' : err.message));
    try {
      if (!req.file) throw new ApiError(400, 'No image received');
      sendSuccess(res, await saveImage(req.file), 'Uploaded', 201);
    } catch (e) { next(e); }
  });
