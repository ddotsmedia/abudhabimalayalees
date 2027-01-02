import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

// Top 5 Priority Technologies session -- this app builds/runs under
// Next's own Turbopack, which has no public Vitest integration, so this
// is a separate, minimal Vite config used ONLY to run tests -- it never
// touches the real `next build`/`next dev` pipeline. `tsconfigPaths()`
// mirrors tsconfig.json's own "@/* -> ./src/*" alias (kept in sync by
// reading tsconfig.json directly rather than hand-duplicating the path
// map here) so test files can import the exact same `@/lib/...`
// specifiers the app code already uses.
export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
    css: false,
    // Playwright suites and the old source copy are not unit tests.
    exclude: ['**/node_modules/**', '.next/**', 'e2e*/**', 'src.backup*/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      // Honest, scoped coverage -- this session added real tests for a
      // deliberately chosen subset of this large, previously-untested
      // codebase (see PROMPTS.md's own writeup), not a wall-to-wall
      // sweep. Reporting coverage only over the files this session
      // actually wrote tests for keeps the number meaningful instead of
      // a misleading near-zero percentage of the entire repo.
      include: [
        'src/lib/date-utils.ts',
        'src/lib/sanitize-html.ts',
        'src/lib/iban-validation.ts',
        'src/lib/emirates-id-validation.ts',
      ],
    },
  },
});
