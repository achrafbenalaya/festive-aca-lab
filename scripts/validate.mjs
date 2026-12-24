// The validation gate. Today it only checks formatting: see the issue.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const tf = process.env.TF_BIN || "terraform";
const infra = fileURLToPath(new URL("../infra", import.meta.url));

const { status, error } = spawnSync(tf, ["fmt", "-check", "-recursive"], { cwd: infra, stdio: "inherit" });
if (error) console.error(error.message);
process.exit(status ?? 1);
