import type { NextFunction, Request, Response } from "express";

// Error shape from docs/api.md: { error: { code, message } }
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if ((err as { type?: string }).type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "INVALID_JSON", message: "The request body is not valid JSON" } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
}

function invalid(message: string): HttpError {
  return new HttpError(400, "INVALID_INPUT", message);
}

// Input checks for request bodies and query strings (trust boundary).
export function stringField(source: unknown, name: string, maxLength = 100): string {
  const value = (source as Record<string, unknown> | undefined)?.[name];
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw invalid(`${name} must be a non-empty text of at most ${maxLength} characters`);
  }
  return value.trim();
}

export function intField(source: unknown, name: string, min: number, max: number): number {
  const value = (source as Record<string, unknown> | undefined)?.[name];
  if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
    throw invalid(`${name} must be a whole number between ${min} and ${max}`);
  }
  return value as number;
}

export function numberField(source: unknown, name: string, min: number, max: number): number {
  const value = (source as Record<string, unknown> | undefined)?.[name];
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw invalid(`${name} must be a number between ${min} and ${max}`);
  }
  return value;
}

export function airportCodeField(source: unknown, name: string): string {
  const code = stringField(source, name, 4).toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) throw invalid(`${name} must be a 4-letter ICAO code, e.g. LFPN`);
  return code;
}

export function dateField(source: unknown, name: string): Date {
  const date = new Date(stringField(source, name, 40));
  if (Number.isNaN(date.getTime())) throw invalid(`${name} must be an ISO 8601 date, e.g. 2026-12-02T09:30:00Z`);
  return date;
}

export function idParam(value: unknown): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, "NOT_FOUND", "Not found");
  return id;
}
