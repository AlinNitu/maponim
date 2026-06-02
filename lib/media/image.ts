// Center-crop an image so its aspect ratio lands inside the bounds the
// image-to-video model accepts. Kling rejects images outside [0.4, 2.5]; we clamp
// to a slightly tighter range. In-range images pass through effectively
// unchanged (the crop expression resolves to the full frame).

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runFfmpeg } from "./ffmpeg";

const MIN_AR = 0.45;
const MAX_AR = 2.4;

export async function clampAspectForVideo(input: Uint8Array): Promise<Uint8Array> {
  const dir = await mkdtemp(join(tmpdir(), "imgcrop-"));
  const inPath = join(dir, "in.jpg");
  const outPath = join(dir, "out.jpg");
  try {
    await writeFile(inPath, input);
    await runFfmpeg([
      "-y",
      "-i",
      inPath,
      // Crop too-wide images down by width and too-tall ones down by height;
      // an in-range image keeps both dimensions. Centered by ffmpeg default.
      "-vf",
      `crop='min(iw,ih*${MAX_AR})':'min(ih,iw/${MIN_AR})'`,
      "-q:v",
      "2",
      outPath,
    ]);
    return new Uint8Array(await readFile(outPath));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
