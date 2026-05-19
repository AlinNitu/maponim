// Extracts a JSON object from an LLM response that may include stray prose or fences.
export function extractJson(text: string): unknown {
  // Strip ```json fences if present.
  let s = text.trim();
  const fence = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fence) s = fence[1].trim();

  // Find the first { and the matching last }.
  const first = s.indexOf("{");
  const last = s.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) {
    throw new Error("No JSON object found in model output");
  }
  const candidate = s.slice(first, last + 1);
  return JSON.parse(candidate);
}
