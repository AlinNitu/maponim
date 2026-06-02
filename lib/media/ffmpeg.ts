// Shared helper for shelling out to the bundled static ffmpeg binary. Kept in
// one place so boomerang/image steps resolve the binary identically. Marked as
// a server-external package in next.config so its __dirname-based path stays
// correct at runtime.

import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

export const ffmpegBin = ffmpegPath;

export function runFfmpeg(args: string[]): Promise<void> {
  if (!ffmpegBin) {
    return Promise.reject(new Error("ffmpeg-static binary not found"));
  }
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegBin as string, args, {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    proc.on("error", reject);
    proc.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-600)}`)),
    );
  });
}
