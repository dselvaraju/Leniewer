/**
 * Leniewer identity on the browser's own surfaces: tab icon, home-screen icon,
 * installed-app manifest and window title. The engine's app shell ships its
 * own; we replace them at start-up from code, so nothing under ohif/ changes.
 */
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#131314"/><rect x="11" y="11" width="42" height="42" rx="10" fill="none" stroke="#E4E2DC" stroke-width="3.2"/><path d="M23 20v24h18" fill="none" stroke="#E4E2DC" stroke-width="4"/><path d="M16 32h32" stroke="#A08CFF" stroke-width="3.2"/></svg>`;

export const LENIEWER_ICON_URL = `data:image/svg+xml,${encodeURIComponent(ICON_SVG)}`;

function setLink(rel: string, href: string, type?: string) {
  document.head.querySelectorAll(`link[rel="${rel}"]`).forEach(el => el.remove());
  const link = document.createElement('link');
  link.rel = rel;
  link.href = href;
  if (type) link.type = type;
  link.dataset.leniewer = 'true';
  document.head.appendChild(link);
}

export function installLeniewerAppShell() {
  document.title = 'Leniewer';
  setLink('icon', LENIEWER_ICON_URL, 'image/svg+xml');
  setLink('shortcut icon', LENIEWER_ICON_URL, 'image/svg+xml');
  setLink('apple-touch-icon', LENIEWER_ICON_URL);
  document.head.querySelectorAll('link[rel="apple-touch-startup-image"]').forEach(el => el.remove());

  const manifest = {
    name: 'Leniewer',
    short_name: 'Leniewer',
    description: 'Leniewer medical image viewer',
    display: 'standalone',
    start_url: `${window.location.origin}${(window as any).PUBLIC_URL ?? '/'}`,
    background_color: '#0B0B0C',
    theme_color: '#131314',
    icons: [{ src: LENIEWER_ICON_URL, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
  try {
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
    setLink('manifest', url);
  } catch {
    // Without Blob URLs the browser keeps the shell's manifest; nothing else depends on it.
  }

  for (const name of ['theme-color', 'application-name', 'apple-mobile-web-app-title']) {
    let meta = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = name;
      document.head.appendChild(meta);
    }
    meta.content = name === 'theme-color' ? '#131314' : 'Leniewer';
  }
}
