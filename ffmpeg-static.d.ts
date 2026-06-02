declare module "ffmpeg-static" {
  // Absolute path to the bundled ffmpeg binary, or null if unavailable for the
  // current platform.
  const path: string | null;
  export default path;
}
