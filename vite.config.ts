import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function readPackageVersion(): string {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8');
    const parsed = JSON.parse(raw) as { version?: string };
    return parsed.version?.trim() || '2.12.0';
  } catch {
    return '2.12.0';
  }
}

function versionManifestPlugin(
  base: string,
  meta: { version: string; buildId: string; buildTime: string },
): Plugin {
  const endpointPath = `${base.endsWith('/') ? base : `${base}/`}version.json`;
  const body = () =>
    JSON.stringify(
      {
        version: meta.version,
        buildId: meta.buildId,
        buildTime: meta.buildTime,
      },
      null,
      2,
    );

  return {
    name: 'terrasphere-version-manifest',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (cleanUrl === endpointPath || cleanUrl === '/version.json') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.end(body());
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: body(),
      });
    },
  };
}

export default defineConfig(() => {
  const base = process.env.VITE_BASE_PATH || '/';
  const appVersion = readPackageVersion();
  const buildTime = new Date().toISOString();
  const buildId = `${appVersion}-${buildTime.replace(/[:.]/g, '').slice(0, 15)}`;

  return {
    base,
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __APP_BUILD_ID__: JSON.stringify(buildId),
      __APP_BUILD_TIME__: JSON.stringify(buildTime),
    },
    plugins: [
      react(),
      tailwindcss(),
      versionManifestPlugin(base, {
        version: appVersion,
        buildId,
        buildTime,
      }),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['apple-touch-icon.png', 'icon.svg'],
        manifest: {
          id: base,
          name: 'TerraSphere 星球造物沙盒',
          short_name: 'TerraSphere',
          description:
            'WebGPU planetary voxel sandbox with Marching Cubes terrain sculpting, Newtonian radial gravity, physics-based SPH fluid simulation, and real-time shadows.',
          theme_color: '#050810',
          background_color: '#050810',
          display: 'standalone',
          start_url: base,
          scope: base,
          icons: [
            {
              src: `${base}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,wasm}'],
          globIgnores: ['**/version.json'],
          runtimeCaching: [
            {
              urlPattern: /\/version\.json(?:\?.*)?$/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
