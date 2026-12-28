import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    svgr({
      svgrOptions: {
        exportType: 'default',
        ref: true,
        svgo: false,
        titleProp: true,
      },
    })
  ],
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler', // or "modern"
        // Avisos de Sass por sintaxis vieja: no cambian cómo se ve el panel.
        silenceDeprecations: ['mixed-decls', 'import', 'global-builtin', 'color-functions', 'legacy-js-api'],
        quietDeps: true,
        additionalData: `@use "/src/styles/_variables.scss" as *;\n`
      }
    }
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
