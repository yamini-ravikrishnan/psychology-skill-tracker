import { describe, expect, it } from 'vitest';
import viteConfigSource from '../../../vite.config.ts?raw';
import swSource from '../../../pwa/sw.ts?raw';
import offlineHtml from '../../../public/offline.html?raw';

describe('PWA configuration and offline security boundaries', () => {
  it('configures manifest icons, standalone display, and excludes index.html from precache', () => {
    expect(viteConfigSource).toContain('VitePWA');
    expect(viteConfigSource).toContain("display: 'standalone'");
    expect(viteConfigSource).toContain('/icons/icon-192.png');
    expect(viteConfigSource).toContain('/icons/icon-512.png');
    expect(viteConfigSource).toContain('/icons/icon-maskable-512.png');
    expect(viteConfigSource).toContain("globPatterns: ['assets/*.{js,css}', 'icons/*.{png,svg}', 'offline.html']");
    expect(viteConfigSource).not.toContain("'index.html'");
    expect(viteConfigSource).not.toContain('*.html');
  });

  it('keeps Supabase APIs, auth, storage, and authenticated pages NetworkOnly', () => {
    expect(swSource).toContain("url.hostname.endsWith('.supabase.co')");
    expect(swSource).toContain("request.mode === 'navigate'");
    expect(swSource).toContain('new NetworkOnly()');
    expect(swSource).toContain("matchPrecache('/offline.html')");
  });

  it('provides a styled Moss & Sage offline fallback page', () => {
    expect(offlineHtml).toContain('Connection Unavailable');
    expect(offlineHtml).toContain('#1F3D2E');
    expect(offlineHtml).toContain('#F7F6F0');
  });
});
