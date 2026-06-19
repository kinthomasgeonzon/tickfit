// Global Express error handler — guarantees every failure uses the spec §6 shape
// { error: { code, message } } and never leaks a stack trace, server path, or raw
// input (EC-9, NFR-Rel-1). Fixes BUG-001 (malformed JSON body -> HTML stack page).
import type { ErrorRequestHandler, Response } from 'express';

interface BodyParserError extends Error {
  type?: string; // body-parser sets e.g. 'entity.parse.failed', 'entity.too.large'
  status?: number;
  statusCode?: number;
}

/** Single place that shapes the spec §6 error body — keeps every branch consistent (DRY). */
function sendError(res: Response, status: number, code: string, message: string): void {
  res.status(status).json({ error: { code, message } });
}

/** Mounted LAST, after all routes. Must keep all four args for Express to treat it as an error handler. */
export const httpErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Domain errors (AuthError, ApiError) carry a numeric status + string code + safe message.
  const domain = err as { status?: unknown; code?: unknown; message?: string };
  if (typeof domain.status === 'number' && typeof domain.code === 'string') {
    sendError(res, domain.status, domain.code, domain.message ?? 'Error');
    return;
  }

  const parseErr = err as BodyParserError;
  const status = parseErr.status ?? parseErr.statusCode;

  // Malformed JSON body from express.json().
  if (parseErr.type === 'entity.parse.failed' || (err instanceof SyntaxError && status === 400)) {
    sendError(res, 400, 'UNKNOWN', 'Request body must be valid JSON');
    return;
  }

  // Body exceeds the configured size cap (spec EC-9 length-cap).
  if (parseErr.type === 'entity.too.large' || status === 413) {
    sendError(res, 413, 'UNKNOWN', 'Request body is too large');
    return;
  }

  // Anything else: never leak internals.
  sendError(res, 500, 'UNKNOWN', 'Something went wrong');
};
