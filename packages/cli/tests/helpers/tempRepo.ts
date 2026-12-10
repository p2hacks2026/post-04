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
    execFileSync('git', ['init', '-q', '--initial-branch=main', '--template=', path]);
    const settings = {
      'user.name': 'dgit test',
      'user.email': 'dgit-test@example.invalid',
      'commit.gpgSign': 'false',
      'core.autocrlf': 'false',
      'core.hooksPath': join(path, '.git', 'test-hooks-disabled'),
    };
    for (const [key, value] of Object.entries(settings)) {
      execFileSync('git', ['-C', path, 'config', '--local', key, value]);
    }
  } catch (error) {
    rmSync(path, { recursive: true, force: true });
    throw error;
  }

  return {
    path,
    cleanup: () => rmSync(path, { recursive: true, force: true }),
  };
}
