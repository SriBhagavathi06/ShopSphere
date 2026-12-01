const cloudinary = require('cloudinary').v2;
const { HttpError } = require('../middleware/error');

const configured = () =>
  !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

function configure() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// Streams the in-memory buffer straight to Cloudinary; nothing touches disk.
function uploadBuffer(buffer, folder = 'shopsphere/products') {
  if (!configured()) throw new HttpError(500, 'Image uploads are not configured on the server');
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, resource_type: 'image' }, (err, result) =>
      err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id })
    );
    stream.end(buffer);
  });
}

async function deleteImage(publicId) {
  if (!publicId || !configured()) return;
  configure();
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (e) {
    console.warn('Cloudinary delete failed:', e.message);
  }
}

module.exports = { uploadBuffer, deleteImage };
