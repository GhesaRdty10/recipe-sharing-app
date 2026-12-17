import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

type Loader<T> = (signal: AbortSignal, userId?: string) => Promise<T>;
type Options = { refreshOnFocus?: boolean; keepOnRefresh?: boolean };

type Result<T> = {
  key: object;
  status: 'loading' | 'ready' | 'error';
  data?: T;
};

const REQUEST_TIMEOUT_MS = 15_000;

// Use a stable loader (module function or useCallback). The account is part of
// the request identity even when the route itself hasn't changed.
export function useScreenQuery<T>(load: Loader<T>, options: Options = {}) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const key = useMemo(() => ({ load, userId }), [load, userId]);
  const [result, setResult] = useState<Result<T>>();
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  const focused = useIsFocused();
  const wasFocused = useRef(focused);
  const { refreshOnFocus = true, keepOnRefresh = false } = options;

  // Hide data from the previous account in the render before effects run.
  const current = result?.key === key ? result : undefined;
  const loading = !current || current.status === 'loading';

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setResult(previous => keepOnRefresh && previous?.key === key && previous.status === 'ready'
      ? previous : { key, status: 'loading' });

    // Settle the UI even if the underlying request ignores cancellation.
    const timer = setTimeout(() => {
      controller.abort();
      setResult({ key, status: 'error' });
    }, REQUEST_TIMEOUT_MS);

    async function run() {
      try {
        const data = await key.load(signal, key.userId);
        if (!signal.aborted) setResult({ key, status: 'ready', data });
      } catch {
        if (!signal.aborted) setResult({ key, status: 'error' });
      } finally {
        clearTimeout(timer);
      }
    }
    void run();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, attempt, keepOnRefresh]);

  // Focus is an extra refresh trigger. Mount, account changes and retry never
  // wait for navigation events or get cancelled by a temporary blur.
  useEffect(() => {
    const returned = focused && !wasFocused.current;
    wasFocused.current = focused;
    if (refreshOnFocus && returned && !loading) retry();
  }, [focused, loading, refreshOnFocus, retry]);

  function update(change: (data: T) => T) {
    setResult(previous => {
      if (previous?.key !== key || previous.status !== 'ready' || previous.data === undefined) return previous;
      return { ...previous, data: change(previous.data) };
    });
  }

  return { data: current?.data, loading, error: current?.status === 'error', retry, update };
}
