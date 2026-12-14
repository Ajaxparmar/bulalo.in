import "dotenv/config";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Workers use Accelerate over HTTPS. Local MongoDB connections need the native engine.
const cli = fileURLToPath(import.meta.resolve("prisma/build/index.js"));
const args = [cli, "generate"];
if (process.env.DATABASE_URL?.startsWith("prisma://")) {
  args.push("--no-engine");
}
execFileSync(process.execPath, args, { stdio: "inherit" });
