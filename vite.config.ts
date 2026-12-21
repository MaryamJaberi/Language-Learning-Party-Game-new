import path from 'path';
import fs from 'fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8'));

export default defineConfig(() => {
    return {
      base: './', // Ensures assets load correctly on GitHub Pages (subpaths & custom domains)
      server: {
        port: 3000,
        host: '0.0.0.0',
        hmr: false,
        headers: {
          'Access-Control-Allow-Origin': '*',
        },
      },
      preview: {
        port: 4173,
        host: '0.0.0.0',
        allowedHosts: true,
      },
      plugins: [
        react(),
        VitePWA({
          registerType: 'autoUpdate',
          includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon.svg'],
          manifest: {
            id: '/',
            name: 'Dour: Language Party Game',
            short_name: 'Dour',
            description: 'A party game for learning languages together: one phone, picture cards, duels and group play.',
            theme_color: '#241442',
            background_color: '#170B2C',
            display: 'standalone',
            orientation: 'portrait',
            start_url: './',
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
            skipWaiting: true,
            clientsClaim: true,
            cleanupOutdatedCaches: true,
            globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,json}'],
            // بخش‌هایی که بدون اینترنت کار نمی‌کنند (نقشه، پروفایل، مربی هوش مصنوعی، بازی آنلاین، جدول امتیاز)
            // از پیش دانلود نمی‌شوند؛ فقط وقتی کاربر بازشان کند (حجم اینترنت کمتر هنگام نصب)
            globIgnores: ['**/downloads/**', '**/assets/aistudio/**', '**/data/decks/*.json', '**/data/scenes/*.json',
              '**/assets/MeetupMapModal-*.js', '**/assets/UserProfileModal-*.js', '**/assets/AICoachChatModal-*.js',
              '**/assets/OnlineLobbyScreen-*.js', '**/assets/OnlineGameplayScreen-*.js', '**/assets/OnlineDuelScreen-*.js',
              '**/assets/LeaderboardModal-*.js', '**/assets/EmailAuthForm-*.js', '**/training-wheels-showcase.html'],
            maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
            runtimeCaching: [
              // همان بخش‌های آنلاین: بار اول دانلود و بعد از حافظه
              {
                urlPattern: /\/assets\/[A-Za-z]+-[\w-]+\.js$/i,
                handler: 'CacheFirst',
                options: { cacheName: 'dour-lazy-code', expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 60 }, cacheableResponse: { statuses: [0, 200] } },
              },
              // تصویرهای کارت و دیکشنری (data/card-images): هر کدام یک بار دانلود (فقط پاسخ ۲۰۰ معتبر کش شود)
              {
                urlPattern: /\/data\/card-images\/.*\.webp$/i,
                handler: 'CacheFirst',
                options: { cacheName: 'dour-card-images-v2', expiration: { maxEntries: 1200, maxAgeSeconds: 60 * 60 * 24 * 180 }, cacheableResponse: { statuses: [200] } },
              },
              // تکه‌های Canva صحنه‌ها (data/art): هر کدام یک بار دانلود و بعد از حافظه خوانده می‌شود (فقط پاسخ ۲۰۰ معتبر)
              {
                urlPattern: /\/data\/art\/.*\.webp$/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'dour-art-v2',
                  expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 180 },
                  cacheableResponse: { statuses: [200] },
                },
              },
              // کارت‌های زبان (data/decks) را خود اپ با contentStore.ts ذخیره می‌کند،
              // فقط اگر کاربر در تنظیمات اجازه داده باشد؛ Service Worker آن‌ها را ذخیره نمی‌کند.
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
          },
        }),
      ],
      build: {
        chunkSizeWarningLimit: 25000,
        rollupOptions: {
          output: {
            manualChunks(id) {
              
              if (id.includes('node_modules/firebase')) {
                return 'firebase-vendor';
              }
              if (id.includes('node_modules/lucide-react')) {
                return 'icons';
              }
            }
          }
        }
      },
      test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: './tests/setup.ts',
        include: ['tests/**/*.{test,spec}.{ts,tsx}'],
        testTimeout: 25000,
        hookTimeout: 25000,
      },
      define: {
        __APP_VERSION__: JSON.stringify(pkg.version || '1.1.4'),
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});

