// fal.ai image-to-video provider. Talks to the fal queue REST API directly
// (submit -> poll -> fetch result) so we avoid adding an SDK dependency, in the
// same spirit as lib/places using plain fetch.
//
// Default model is Kling 1.6 standard image-to-video. Swap via FAL_VIDEO_MODEL;
// note that a different model may expect different input fields than the ones
// we send below.

const FAL_QUEUE_BASE = "https://queue.fal.run";
const DEFAULT_MODEL = "fal-ai/kling-video/v1.6/standard/image-to-video";
const POLL_INTERVAL_MS = 3000;
const MAX_WAIT_MS = 5 * 60 * 1000;

export interface ImageToVideoResult {
  bytes: Uint8Array;
  contentType: string;
}

interface QueueSubmitResponse {
  request_id: string;
  status_url: string;
  response_url: string;
}

interface QueueStatusResponse {
  status: "IN_QUEUE" | "IN_PROGRESS" | "COMPLETED";
}

interface VideoOutput {
  video?: { url?: string; content_type?: string };
}

const authHeaders = (key: string) => ({ Authorization: `Key ${key}` });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function safeText(res: Response): Promise<string> {
  try {
    return (await res.text()).slice(0, 500);
  } catch {
    return "<no body>";
  }
}

export async function generateImageToVideo({
  imageUrl,
  prompt,
  negativePrompt,
}: {
  imageUrl: string;
  prompt: string;
  negativePrompt?: string;
}): Promise<ImageToVideoResult> {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("FAL_KEY is not set");
  const model = process.env.FAL_VIDEO_MODEL || DEFAULT_MODEL;
  // Generation length. The default model (Kling) only accepts "5" or "10"; for
  // a true sub-5s clip switch FAL_VIDEO_MODEL to an SVD-class model. We loop a
  // shorter window on the client regardless (see HeroVideo LOOP_SECONDS).
  const duration = process.env.FAL_VIDEO_DURATION || "5";
  // Kling guidance scale (0-1). Lower = the model takes more liberty and
  // produces more motion; higher = more faithful but stiller. Default 0.3 to
  // favor visible movement.
  const cfgScale = process.env.FAL_VIDEO_CFG_SCALE
    ? Number(process.env.FAL_VIDEO_CFG_SCALE)
    : 0.3;

  // 1) Submit the job to the queue.
  const submit = await fetch(`${FAL_QUEUE_BASE}/${model}`, {
    method: "POST",
    headers: { ...authHeaders(key), "Content-Type": "application/json" },
    body: JSON.stringify({
      image_url: imageUrl,
      prompt,
      negative_prompt: negativePrompt,
      duration,
      aspect_ratio: "16:9",
      cfg_scale: cfgScale,
    }),
  });
  if (!submit.ok) {
    throw new Error(
      `fal submit failed (${submit.status}): ${await safeText(submit)}`,
    );
  }
  const queued = (await submit.json()) as QueueSubmitResponse;

  // 2) Poll until the job completes (or we hit the wall-clock budget).
  const startedAt = Date.now();
  let completed = false;
  while (Date.now() - startedAt < MAX_WAIT_MS) {
    await sleep(POLL_INTERVAL_MS);
    const statusRes = await fetch(queued.status_url, {
      headers: authHeaders(key),
    });
    if (!statusRes.ok) continue;
    const status = (await statusRes.json()) as QueueStatusResponse;
    if (status.status === "COMPLETED") {
      completed = true;
      break;
    }
  }
  if (!completed) throw new Error("fal video generation timed out");

  // 3) Fetch the model output, then download the produced video bytes.
  const resultRes = await fetch(queued.response_url, {
    headers: authHeaders(key),
  });
  if (!resultRes.ok) {
    throw new Error(
      `fal result fetch failed (${resultRes.status}): ${await safeText(resultRes)}`,
    );
  }
  const result = (await resultRes.json()) as VideoOutput;
  const videoUrl = result.video?.url;
  if (!videoUrl) throw new Error("fal result missing video url");

  const videoRes = await fetch(videoUrl);
  if (!videoRes.ok) {
    throw new Error(`video download failed (${videoRes.status})`);
  }
  const contentType =
    result.video?.content_type ||
    videoRes.headers.get("content-type") ||
    "video/mp4";
  const bytes = new Uint8Array(await videoRes.arrayBuffer());
  return { bytes, contentType };
}
