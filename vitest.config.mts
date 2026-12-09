import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['packages/{cli,overlay}/tests/**/*.test.ts', 'packages/overlay/tests/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      include: [
        'packages/cli/src/gitStats.ts',
        'packages/overlay/src/main/services/physicalPush.ts',
        'packages/overlay/src/main/services/effectServer.ts',
        'packages/overlay/src/renderer/constants/effectRules.ts',
        'packages/overlay/src/renderer/effects/EffectLayer.tsx',
        'packages/overlay/src/renderer/effects/ScreenFlash.tsx',
        'packages/overlay/src/renderer/hooks/useEffectPlays.ts',
      ],
      reporter: ['text', 'html'],
    },
  },
});
