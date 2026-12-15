import { v2 as cloudinary } from "cloudinary";

export function configureCloudinary() {
  const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key,
    CLOUDINARY_API_SECRET: api_secret } = process.env;
  if (!cloud_name || !api_key || !api_secret || api_secret === api_key || api_secret === "<your_api_secret>") {
    throw new Error("Cloudinary credentials are missing. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET on the server.");
  }
  cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
}

/** @param {Buffer} bytes @param {string} publicId @returns {Promise<string>} */
export function uploadImage(bytes, publicId) {
  configureCloudinary();
  return new Promise((resolve, reject) => {
    const fail = (error) => reject(new Error(
      "Cloudinary upload failed" + (error?.http_code ? " (HTTP " + error.http_code + ")" : "") + "."
    ));
    const stream = cloudinary.uploader.upload_stream({
      public_id: publicId,
      resource_type: "image",
      allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
      overwrite: false,
    }, (error, result) => {
      if (error || !result?.secure_url) return fail(error);
      resolve(result.secure_url.replace("/image/upload/", "/image/upload/f_auto,q_auto/"));
    });
    stream.on("error", fail);
    stream.end(bytes);
  });
}
