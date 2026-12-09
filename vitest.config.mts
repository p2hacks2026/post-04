import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['packages/{cli,overlay}/tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: [
        'packages/cli/src/gitStats.ts',
        'packages/overlay/src/main/services/physicalPush.ts',
        'packages/overlay/src/renderer/constants/effectRules.ts',
      ],
      reporter: ['text', 'html'],
    },
  },
});
