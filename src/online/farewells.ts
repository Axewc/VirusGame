import { RETRIES, type Wire } from './link.ts';

/** Leaving has to reach the server, or the others would wait for somebody who is not there. `keep` remembers what is still to be said. */
export function farewells(wire: Wire, keep: (codes: readonly string[]) => void) {
  /** Each room, with what is being asked about it. */
  const pending = new Map<string, Promise<void>>();

  const tell = async (code: string, tries: number): Promise<void> => {
    const answer = await wire.ask({ type: 'leave' }, code, null);
    if (!pending.has(code)) return;
    // It stays to be said, by the new version.
    if (!answer.ok && answer.why === 'outdated') return;
    if (!answer.ok && (answer.why === 'offline' || answer.why === 'busy')) {
      const wait = RETRIES[Math.min(tries, RETRIES.length - 1)]!;
      setTimeout(() => pending.has(code) && pending.set(code, tell(code, tries + 1)), wait);
      return;
    }
    pending.delete(code);
    keep([...pending.keys()]);
  };

  return {
    leave: (code: string) => {
      if (pending.has(code)) return;
      pending.set(code, Promise.resolve());
      keep([...pending.keys()]);
      pending.set(code, tell(code, 0));
    },
    /** They want to be in that room again. Wait for it: what is already on its way must not arrive later and take them out.
     * True if there was something to say: if they do not get in, it still has to be said. */
    back: async (code: string): Promise<boolean> => {
      const last = pending.get(code);
      if (!last) return false;
      pending.delete(code);
      keep([...pending.keys()]);
      await last;
      return true;
    },
  };
}
