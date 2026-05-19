import Anthropic from "@anthropic-ai/sdk";
import { assertEnv } from "@/lib/utils";

let _client: Anthropic | null = null;

export function anthropic(): Anthropic {
  if (_client) return _client;
  _client = new Anthropic({ apiKey: assertEnv("ANTHROPIC_API_KEY") });
  return _client;
}

export const ANTHROPIC_MODEL =
  process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";
