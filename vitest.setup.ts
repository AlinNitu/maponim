// Loads .env.local into process.env for tests that need real credentials
// (the opt-in LLM eval). No-op when the file is absent (e.g. CI). Never
// overrides variables already set in the environment.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(__dirname, ".env.local");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}
