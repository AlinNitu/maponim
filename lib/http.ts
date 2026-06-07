// Server-side HTTP helpers for API routes.
//
// The goal: never leak internal error detail (DB column names, upstream API
// payloads, stack traces) to clients. Log the real error server-side, return a
// generic message to the caller. Use this for *unexpected* failures only —
// genuine user-facing validation messages (e.g. zod errors, "Invalid url")
// should still be returned directly.

import { NextResponse } from "next/server";

/**
 * Log an unexpected error with a context tag and return a generic 500.
 * The real detail goes to the server logs; the client gets `clientMessage`.
 */
export function serverError(
  context: string,
  err: unknown,
  clientMessage = "Something went wrong. Please try again.",
): NextResponse {
  console.error(
    `[${context}]`,
    err instanceof Error ? err.stack ?? err.message : err,
  );
  return new NextResponse(clientMessage, { status: 500 });
}
