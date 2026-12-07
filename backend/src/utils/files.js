const fs = require('fs');
const path = require('path');
const logger = require('../config/logger');

// Absolute folder where profile pictures are stored (mounted as a Docker volume)
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Public URL prefix used in the API responses
const PUBLIC_PREFIX = '/uploads/';

// Turns a stored public path ("/uploads/abc.png") into a safe absolute path inside UPLOAD_DIR.
// Returns null for anything that would escape the folder (path traversal protection).
function resolveStoredPath(publicPath) {
  if (!publicPath || typeof publicPath !== 'string' || !publicPath.startsWith(PUBLIC_PREFIX)) return null;
  const name = path.basename(publicPath);
  if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(name)) return null;
  const full = path.join(UPLOAD_DIR, name);
  return full.startsWith(UPLOAD_DIR + path.sep) ? full : null;
}

// Best-effort delete; never throws
async function removeFile(fullPath) {
  if (!fullPath) return;
  try {
    await fs.promises.unlink(fullPath);
  } catch (err) {
    if (err.code !== 'ENOENT') logger.warn(`Could not delete file ${path.basename(fullPath)}: ${err.code}`);
  }
}

const removeStored = (publicPath) => removeFile(resolveStoredPath(publicPath));
const removeUploaded = (file) => (file && file.path ? removeFile(file.path) : Promise.resolve());

module.exports = { UPLOAD_DIR, PUBLIC_PREFIX, resolveStoredPath, removeStored, removeUploaded };
