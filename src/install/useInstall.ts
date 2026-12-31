export type Install = {
  /** Opens the browser's install dialog, where there is one. */
  prompt: (() => void) | null;
  /** How to install by hand, where the browser cannot be asked. */
  hint: string | null;
};

/** Native apps are already installed. See useInstall.web.ts. */
export const useInstall = (): Install => ({ prompt: null, hint: null });
