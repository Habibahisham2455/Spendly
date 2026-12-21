import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
    // The workflow sets VITE_BASE to /<repo-name>/ for GitHub Pages.
    // Locally it is empty, so the base is just /.
    base: process.env.VITE_BASE || '/',
    plugins: [react(), tailwindcss()],
    server: {
        allowedHosts: true, // lets the ngrok link work while developing
    },
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: './tests/setup.js',
    },
})