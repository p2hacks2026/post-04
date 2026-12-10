import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface TempRepo {
  path: string;
  cleanup: () => void;
}

export function createTempRepo(): TempRepo {
  const path = mkdtempSync(join(tmpdir(), 'dgit-test-'));

  try {
    execFileSync('git', ['init', '-q', path]);
    execFileSync('git', ['-C', path, 'config', 'user.name', 'dgit test']);
    execFileSync('git', ['-C', path, 'config', 'user.email', 'dgit-test@example.invalid']);
  } catch (error) {
    rmSync(path, { recursive: true, force: true });
    throw error;
  }

  return {
    path,
    cleanup: () => rmSync(path, { recursive: true, force: true }),
  };
}
