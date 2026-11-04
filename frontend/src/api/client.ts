// Small fetch wrapper. The session cookie `sid` is httpOnly: the browser sends it by itself.
// Every error becomes an ApiError with the status and the code of docs/api.md.

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  return new ApiError(0, "UNKNOWN", e instanceof Error ? e.message : "Something went wrong.");
}

type SessionListener = () => void;
const sessionListeners = new Set<SessionListener>();

/** Called when a route answers 401 NOT_LOGGED_IN while the app thought the user was logged in. */
export function onSessionExpired(listener: SessionListener): () => void {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
}

export type Method = "GET" | "POST" | "PUT" | "DELETE";

interface RequestOptions {
  /** A 401 on this call is expected (login, current user): do not announce an expired session. */
  quiet401?: boolean;
}

export async function request<T>(
  method: Method,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? { Accept: "application/json" } : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Cannot reach the server.");
  }

  if (res.status === 204) return undefined as T;

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    const err = (payload as { error?: { code?: string; message?: string } } | null)?.error;
    const error = new ApiError(res.status, err?.code ?? "HTTP_" + res.status, err?.message ?? "Something went wrong.");
    if (res.status === 401 && !options.quiet401) sessionListeners.forEach((l) => l());
    throw error;
  }
  return payload as T;
}

export function query(params: Record<string, string | number | undefined | null>): string {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") usp.set(k, String(v));
  }
  const s = usp.toString();
  return s ? "?" + s : "";
}
