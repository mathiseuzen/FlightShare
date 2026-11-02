import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getMockUsed, subscribeMockUsed } from "../api/mock";
import { toApiError, type ApiError } from "../api/client";

interface AsyncState<T> {
  data?: T;
  error?: ApiError;
  loading: boolean;
}

/** Loads data when `deps` change. `reload` loads it again and keeps the old data on screen meanwhile. */
export function useAsync<T>(load: () => Promise<T>, deps: readonly unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ loading: true });
  const [tick, setTick] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let alive = true;
    setState((s) => ({ data: s.data, loading: true }));
    loadRef.current().then(
      (data) => alive && setState({ data, loading: false }),
      (e: unknown) => alive && setState({ loading: false, error: toApiError(e) }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}

/** Sets the browser tab title; the first heading of a page should say the same thing. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · FlightShare` : "FlightShare";
  }, [title]);
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

/** The simulated routes used so far (development only). */
export function useMockUsed(): readonly string[] {
  return useSyncExternalStore(subscribeMockUsed, getMockUsed, getMockUsed);
}

/** A value that follows `value` after `ms` without change. */
export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
