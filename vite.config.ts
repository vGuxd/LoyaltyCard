import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: './',
    build: {
      cssCodeSplit: false,
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          id: './',
          name: 'Passmark Staff Scanner & Loyalty',
          short_name: 'Passmark',
          description: 'Wallet loyalty cards and instant checkout scanner for small businesses.',
          theme_color: '#0B0B0B',
          background_color: '#8E1B24',
          display: 'standalone',
          start_url: './?view=scanner',
          scope: './',
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallbackDenylist: [/^\/api\//],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      {
        name: 'copy-unbundled-src-assets-and-inline-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const indexHtmlPath = path.join(distDir, 'index.html');
          if (fs.existsSync(indexHtmlPath)) {
            let html = fs.readFileSync(indexHtmlPath, 'utf8');

            // Remove static fallback redirect stub from compiled bundle
            html = html.replace(/<script\s+data-static-fallback>[\s\S]*?<\/script>/g, '');
            // Remove modulepreload hints for external chunks
            html = html.replace(/<link[^>]+rel="modulepreload"[^>]*>/g, '');

            // Inline stylesheet links
            html = html.replace(
              /<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/g,
              (match, href: string) => {
                const rel = href.replace(/^\.\//, '').replace(/^\//, '');
                const cssPath = path.join(distDir, rel);
                if (!fs.existsSync(cssPath)) return match;
                const css = fs.readFileSync(cssPath, 'utf8');
                return `<style>${css}</style>`;
              },
            );

            // Inline main module script
            html = html.replace(
              /<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
              (match, src: string) => {
                const rel = src.replace(/^\.\//, '').replace(/^\//, '');
                const jsPath = path.join(distDir, rel);
                if (!fs.existsSync(jsPath)) return match;
                const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');
                return `<script type="module">${js}</script>`;
              },
            );

            fs.writeFileSync(indexHtmlPath, html, 'utf8');
            fs.writeFileSync(path.join(distDir, '404.html'), html, 'utf8');
            fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');

            // Sync self-contained single-file bundle to docs/index.html so GitHub Pages / root exports work immediately
            const docsDir = path.resolve(__dirname, 'docs');
            fs.mkdirSync(docsDir, {recursive: true});
            fs.writeFileSync(path.join(docsDir, 'index.html'), html, 'utf8');
            fs.writeFileSync(path.join(docsDir, '404.html'), html, 'utf8');
            fs.writeFileSync(path.join(docsDir, '.nojekyll'), '', 'utf8');
            for (const assetName of ['apple-touch-icon.png', 'icon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'manifest.webmanifest']) {
              const srcFile = path.join(distDir, assetName);
              if (fs.existsSync(srcFile)) {
                fs.copyFileSync(srcFile, path.join(docsDir, assetName));
              }
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
