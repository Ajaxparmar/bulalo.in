import "dotenv/config";
import { defineConfig } from "prisma/config";

// Keep DATABASE_URL in the schema so client generation can run without secrets.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
});
