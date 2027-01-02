import { Platform, Share } from 'react-native';
import { codeFrom } from '../../room/request.ts';
import { spaced } from './words.ts';

// The address of a room, for whoever plays in a browser. It only has the code.

const SITE = 'https://cyber-systems-seven.vercel.app';
const NAME = 'sala';
const isWeb = Platform.OS === 'web';

/** The room in the address, if it looks like one. */
export const roomInAddress = (): string | null => (isWeb ? codeFrom(new URLSearchParams(location.search).get(NAME) ?? '') : null);

/** Whether they came with an invitation, even if it was cut on the way. */
export const invitedByAddress = (): boolean => isWeb && Boolean(new URLSearchParams(location.search).get(NAME));

export function showInAddress(code: string | null) {
  if (isWeb) history.replaceState(null, '', code ? `${location.pathname}?${NAME}=${code}` : location.pathname);
}

/** What happened, in words, or null if there is nothing to say. */
export async function share(code: string, title: string): Promise<string | null> {
  const url = `${isWeb ? location.origin : SITE}/?${NAME}=${code}`;
  const text = `Juega conmigo en ${title}. Sala ${spaced(code)}`;
  if (!isWeb) {
    await Share.share({ message: `${text}\n${url}` }).catch(() => {});
    return null;
  }
  // On a computer, a menu to share is more in the way than of help.
  if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, text, url });
      return null;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return null;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'Enlace copiado';
  } catch {
    return `Copia este enlace: ${url}`;
  }
}
