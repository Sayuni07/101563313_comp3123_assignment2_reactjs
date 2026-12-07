const crypto = require('crypto');
const fs = require('fs');
const multer = require('multer');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');
const { UPLOAD_DIR, removeUploaded } = require('../utils/files');

const MAX_MB = Number(process.env.MAX_UPLOAD_MB) > 0 ? Number(process.env.MAX_UPLOAD_MB) : 2;

// Only these image types are accepted. The extension comes from the MIME type,
// never from the original file name.
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  // Random 128-bit name -> unique, unguessable, no path characters from the client
  filename: (_req, file, cb) => cb(null, `${crypto.randomBytes(16).toString('hex')}.${TYPES[file.mimetype]}`)
});

const multerUpload = multer({
  storage,
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 1, fields: 20 },
  fileFilter: (_req, file, cb) => {
    if (!TYPES[file.mimetype]) {
      return cb(new AppError(400, 'Invalid file type. Only JPEG, PNG and WebP images are allowed.'));
    }
    cb(null, true);
  }
}).single('profile_picture');

// Checks the real file signature ("magic bytes") so a renamed .exe/.html is rejected
// even when the client lies about the Content-Type.
function hasImageSignature(filePath, mimetype) {
  const buf = Buffer.alloc(12);
  const fd = fs.openSync(filePath, 'r');
  try { fs.readSync(fd, buf, 0, 12, 0); } finally { fs.closeSync(fd); }
  if (mimetype === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mimetype === 'image/png') return buf.toString('hex', 0, 8) === '89504e470d0a1a0a';
  if (mimetype === 'image/webp') return buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

module.exports = (req, res, next) => {
  multerUpload(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        const msg = err.code === 'LIMIT_FILE_SIZE'
          ? `File too large. Maximum size is ${MAX_MB} MB.`
          : err.code === 'LIMIT_UNEXPECTED_FILE'
            ? 'Unexpected file field. Use the field name "profile_picture".'
            : `Upload error: ${err.message}`;
        return next(new AppError(400, msg));
      }
      return next(err);
    }
    if (req.file) {
      let ok = false;
      try { ok = hasImageSignature(req.file.path, req.file.mimetype); } catch { ok = false; }
      if (!ok) {
        await removeUploaded(req.file);
        logger.warn(`Upload rejected: content does not match ${req.file.mimetype}`);
        return next(new AppError(400, 'Invalid file type. The file content is not a valid image.'));
      }
    }
    if (req.body === undefined) req.body = {};
    next();
  });
};

module.exports.MAX_MB = MAX_MB;
