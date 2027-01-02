// Only the exported site has a service worker: the dev server must never be cached.
if ('serviceWorker' in navigator) {
  addEventListener('load', async () => {
    const response = await fetch('/sw.js', { method: 'HEAD' }).catch(() => null);
    if (response?.headers.get('content-type')?.includes('javascript')) navigator.serviceWorker.register('/sw.js');
  });
}
