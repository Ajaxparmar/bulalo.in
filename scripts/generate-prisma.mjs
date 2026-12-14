import "dotenv/config";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// OpenNext runs the build again in standalone mode. The Worker runtime
// secret may differ from the URL available to the build process.
const workerBuild =
  process.env.NEXT_PRIVATE_STANDALONE === "true" && existsSync("open-next.config.ts");
const cli = fileURLToPath(import.meta.resolve("prisma/build/index.js"));
const args = [cli, "generate"];
if (workerBuild || process.env.DATABASE_URL?.startsWith("prisma://")) {
  args.push("--no-engine");
}
execFileSync(process.execPath, args, { stdio: "inherit" });
