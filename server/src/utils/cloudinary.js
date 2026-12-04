import { v2 as cloudinary } from 'cloudinary';

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

/** Upload one image buffer and return its HTTPS URL. */
export function uploadImageBuffer(buffer) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'stagespot', resource_type: 'image' },
      (error, result) => {
        if (error || !result?.secure_url) {
          reject(error || new Error('Cloudinary did not return an image URL.'));
          return;
        }
        resolve(result.secure_url);
      }
    );

    stream.end(buffer);
  });
}
