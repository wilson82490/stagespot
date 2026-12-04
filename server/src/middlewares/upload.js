import multer from 'multer';

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    cb(null, true);
    return;
  }
  const error = new Error('Only image files can be uploaded.');
  error.statusCode = 400;
  cb(error);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
});

/**
 * Accept up to 5 images when the request is multipart.
 * JSON requests (image URLs only) skip Multer.
 */
export function uploadSpaceImages(req, res, next) {
  const type = req.headers['content-type'] || '';

  if (!type.includes('multipart/form-data')) {
    next();
    return;
  }

  upload.array('images', 5)(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      error.statusCode = 400;
      if (error.code === 'LIMIT_FILE_SIZE') {
        error.message = 'Each image must be 5 MB or smaller.';
      } else if (error.code === 'LIMIT_FILE_COUNT') {
        error.message = 'You can upload up to 5 images.';
      }
    } else if (!error.statusCode) {
      error.statusCode = 400;
    }

    next(error);
  });
}
