import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const CDN_IMPORTS: Record<string, string> = {
  'firebase/app': 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js',
  'firebase/auth': 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js',
  'firebase/firestore': 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js',
  'pdfjs-dist': 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs',
  docx: 'https://cdn.jsdelivr.net/npm/docx@9.21.0/+esm',
  exceljs: 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/+esm',
  'pdf-lib': 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm',
};

export default defineConfig(() => {
  return {
    plugins: [
      {
        name: 'cdn-externals',
        enforce: 'pre',
        resolveId(source: string) {
          const mapped = CDN_IMPORTS[source];
          if (mapped) {
            return { id: mapped, external: true };
          }
          return null;
        },
      },
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      sourcemap: false,
      emptyOutDir: true,
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/private/**', '**/scripts/**'],
      },
    },
  };
});
