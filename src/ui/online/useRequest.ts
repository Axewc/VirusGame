import { useEffect, useRef, useState } from 'react';
import type { RoomState, Trouble } from '../../online/link.ts';
import type { Command } from '../../room/room.ts';
import { INSIDE, WHY } from './words.ts';

/** Asks for things in the order in which they were touched, and keeps why the last one could not be done. */
export function useRequest({ room, lost }: RoomState, ask: (command: Command) => Promise<Trouble | null>) {
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const line = useRef<{ key: string; done: Promise<unknown> } | null>(null);

  // Something else has happened since, so it may no longer be true.
  useEffect(() => setTrouble(null), [room.revision]);

  const request = async (command: Command): Promise<boolean> => {
    const key = JSON.stringify(command);
    // A double tap. Two bots, on the other hand, are two bots.
    if (line.current?.key === key && command.type !== 'addBot') return true;
    setTrouble(null);
    const before = line.current?.done;
    const done = Promise.resolve(before).then(() => ask(command));
    const mine = { key, done };
    line.current = mine;
    const why = await done;
    if (line.current === mine) line.current = null;
    setTrouble(why);
    return why === null;
  };
  // While there is no connection, that is what has to be said.
  return { request, text: lost ? 'Sin conexión. Reintentando…' : trouble ? (INSIDE[trouble] ?? WHY[trouble]) : '' };
}
