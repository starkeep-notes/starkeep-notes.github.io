import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // Stylesheets are empty in tests otherwise; `notePaperContrast.test.ts` reads this one.
    css: { include: /note-paper-themes\.css/ },
  },
})
