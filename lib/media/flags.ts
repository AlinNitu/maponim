// Master switch for the AI cinemagraph hero (Tier 2).
//
// Off by default: the build skips video generation and the hero renders the
// Ken Burns still instead of any stored video. The whole fal.ai integration
// stays in place — set CINEMAGRAPH_ENABLED=true to turn it back on.
export function cinemagraphEnabled(): boolean {
  return process.env.CINEMAGRAPH_ENABLED === "true";
}
