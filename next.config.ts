import type { NextConfig } from "next";
import images from "./cloudinary-images.json";

const nextConfig: NextConfig = {
  // A business can submit a 3 MB logo and a 3 MB cover together.
  experimental: { serverActions: { bodySizeLimit: "7mb" } },
  async redirects() {
    return Object.entries<string>(images).map(([source, destination]) => ({
      source, destination, permanent: false,
    }));
  },
};

export default nextConfig;
