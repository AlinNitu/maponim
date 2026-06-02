// Turn a generated clip into a seamless loop: play forward, then reversed, and
// concatenate. Native HTML <video loop> then plays it with no visible seam,
// which a raw AI clip never has (its last frame doesn't match its first).
//
// Done server-side with a bundled static ffmpeg binary because reversing H.264
// in the browser (frame-by-frame seeking) is choppy. Best-effort: the caller
// falls back to the raw clip if this throws.

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runFfmpeg } from "./ffmpeg";

export async function makeBoomerang(
  input: Uint8Array,
  opts: { sourceSeconds?: number | null } = {},
): Promise<Uint8Array> {
  const dir = await mkdtemp(join(tmpdir(), "boomerang-"));
  const inPath = join(dir, "in.mp4");
  const outPath = join(dir, "out.mp4");
  try {
    await writeFile(inPath, input);

    const args: string[] = ["-y"];
    // Trim the source to the first N seconds before mirroring, so the final
    // seamless loop is ~2N seconds. Omit to mirror the whole clip.
    if (opts.sourceSeconds && opts.sourceSeconds > 0) {
      args.push("-t", String(opts.sourceSeconds));
    }
    args.push(
      "-i",
      inPath,
      "-filter_complex",
      "[0:v]split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0,format=yuv420p[v]",
      "-map",
      "[v]",
      "-an",
      "-movflags",
      "+faststart",
      outPath,
    );

    await runFfmpeg(args);
    return new Uint8Array(await readFile(outPath));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
