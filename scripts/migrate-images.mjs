import "dotenv/config";
import { createHash } from "node:crypto";
import { readFile, readdir, rename, writeFile } from "node:fs/promises";
import { configureCloudinary, uploadImage } from "../app/lib/cloudinary.mjs";

const manifest = "cloudinary-images.json";
const images = JSON.parse(await readFile(manifest, "utf8"));
const sources = ["/bulalo-logo.png"];
for (const file of await readdir("public/uploads", { recursive: true, withFileTypes: true })) {
  if (file.isFile() && /\.(png|jpe?g|gif|webp)$/i.test(file.name)) {
    sources.push("/" + file.parentPath.replaceAll("\\", "/").slice("public/".length) + "/" + file.name);
  }
}

const dryRun = process.argv.includes("--dry-run");
if (!dryRun) configureCloudinary();
let pending = 0;
let uploaded = 0;
for (const source of sources.sort()) {
  if (!/^\/[\w./-]+$/.test(source)) throw new Error("Unsupported local path: " + source);
  const bytes = await readFile("public" + source);
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 24);
  const folder = source.startsWith("/uploads/") ? source.split("/")[2] : "brand";
  const publicId = "bulalo/" + folder + "/" + hash;
  const existing = images[source];
  if (existing?.startsWith("https://res.cloudinary.com/" + process.env.CLOUDINARY_CLOUD_NAME + "/")
      && existing.includes("/" + publicId + ".")) continue;
  pending++;
  if (dryRun) continue;
  try {
    images[source] = await uploadImage(bytes, publicId);
  } catch (error) {
    console.error(source, error.message);
    process.exitCode = 1;
    break;
  }
  await writeFile(manifest + ".tmp", JSON.stringify(images, null, 2) + "\n");
  await rename(manifest + ".tmp", manifest);
  uploaded++;
  console.log("Uploaded", source);
}
console.log(dryRun ? pending + " pending out of " + sources.length : uploaded + " uploaded this run");
