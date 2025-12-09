
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { splitVendorChunkPlugin } from 'vite';
// Note: You need to install vite-plugin-compression: npm install vite-plugin-compression -D
// import viteCompression from 'vite-plugin-compression'; 

export default defineConfig({
  plugins: [
    react(), 
    splitVendorChunkPlugin(),
    // viteCompression({ algorithm: 'brotliCompress' }) // Uncomment after installing
  ],
  build: {
    target: 'esnext',
    minify: 'esbuild',
    cssCodeSplit: true,
    sourcemap: false, 
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'react-vendor';
            }
            if (id.includes('@supabase')) {
              return 'supabase-vendor';
            }
            if (id.includes('chart.js') || id.includes('react-chartjs-2')) {
              return 'charts-vendor';
            }
            if (id.includes('xlsx') || id.includes('jspdf')) {
              return 'heavy-utils-vendor';
            }
            return 'vendor';
          }
        },
      },
    },
  },
});
