import { useCallback, useEffect, useRef, useState } from 'react';
import type { Person } from './shared';

/** Walks through people one at a time and loads the next ones when the last loaded person is passed. */
export function useQueue(load: (afterId?: string) => Promise<Person[]>) {
  const [people, setPeople] = useState<Person[]>([]);
  const [at, setAt] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'end' | 'error'>('loading');
  const loader = useRef(load);
  const running = useRef(false);

  const more = useCallback(async (afterId?: string) => {
    if (running.current) return;
    running.current = true;
    setState('loading');
    try {
      const next = await loader.current(afterId);
      setPeople((p) => [...p, ...next]);
      setState(next.length ? 'ready' : 'end');
    } catch {
      setState('error');
    } finally {
      running.current = false;
    }
  }, []);
  useEffect(() => void more(), [more]);

  const next = () => {
    setAt(at + 1);
    if (at + 1 >= people.length) void more(people.at(-1)?.id);
  };
  return { person: people[at], at, state, next, back: () => setAt(Math.max(0, at - 1)), retry: () => void more(people.at(-1)?.id) };
}
