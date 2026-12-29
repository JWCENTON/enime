import { defineConfig } from 'vite';

// Generated benchmark recordings and test evidence never affect the running application.
export default defineConfig({
  server: {
    watch: {
      ignored: [
        '**/artifacts/**',
        '**/coverage/**',
        '**/test-results/**',
        '**/playwright-report/**',
        '**/.npm-cache/**',
        '**/.playwright-cache/**',
      ],
    },
  },
});
