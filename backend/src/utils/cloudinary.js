const cloudinary = require("cloudinary").v2;
const { HttpError } = require("../middleware/error");

// Check whether Cloudinary credentials are available.
const configured = () =>
  !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

// Configure Cloudinary.
function configure() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// Upload an image directly from memory to Cloudinary.
function uploadBuffer(buffer, folder = "shopsphere/products") {
  if (!configured()) {
    throw new HttpError(500, "Image uploads are not configured on the server");
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new HttpError(400, "Invalid or empty image file");
  }

  configure();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (err, result) => {
        if (err) {
          return reject(err);
        }

        if (!result || !result.secure_url) {
          return reject(new Error("Cloudinary image upload failed"));
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    stream.on("error", reject);
    stream.end(buffer);
  });
}

// Delete an image from Cloudinary.
async function deleteImage(publicId) {
  if (!publicId || !configured()) {
    return;
  }

  configure();

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.warn("Cloudinary delete failed:", error.message);
  }
}

module.exports = {
  uploadBuffer,
  deleteImage,
};
