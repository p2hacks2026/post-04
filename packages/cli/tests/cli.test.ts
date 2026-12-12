import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { WebSocketServer } from 'ws';
import { afterEach, describe, expect, it } from 'vitest';
import type { GitCommandEvent } from '@dgit/shared';
import { createTempRepo, type TempRepo } from './helpers/tempRepo';

const DGIT_ENTRY_PATH = fileURLToPath(new URL('../dist/index.js', import.meta.url));
const TEST_TIMEOUT_MS = 10_000;
let repo: TempRepo;

interface CommandResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

function runDgit(args: string[], effectUrl: string): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [DGIT_ENTRY_PATH, ...args], {
      cwd: repo.path,
      env: { ...process.env, DGIT_EFFECT_WS_URL: effectUrl },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (part: string) => (stdout += part));
    child.stderr.setEncoding('utf8').on('data', (part: string) => (stderr += part));
    child.once('error', reject);
    child.once('close', (exitCode) => resolve({ exitCode, stdout, stderr }));
  });
}

afterEach(() => repo?.cleanup());

describe('dgit CLI', () => {
  it('Git の status と同じ結果を返す', async () => {
    repo = createTempRepo();
    writeFileSync(join(repo.path, 'sample.py'), 'print("hello")\n');

    const actual = await runDgit(['status', '--short'], 'ws://127.0.0.1:0');
    const expected = execFileSync('git', ['status', '--short'], {
      cwd: repo.path,
      encoding: 'utf8',
    });

    expect(actual.exitCode).toBe(0);
    expect(actual.stdout).toBe(expected);
  });

  it(
    'commit が実際に作られ、変更行数と対象リポジトリを送る',
    async () => {
      repo = createTempRepo();
      writeFileSync(join(repo.path, 'sample.py'), 'first line\nsecond line\n');
      execFileSync('git', ['add', 'sample.py'], { cwd: repo.path });

      const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
      try {
        await new Promise<void>((resolve, reject) => {
          server.once('listening', resolve);
          server.once('error', reject);
        });
        const address = server.address();
        if (typeof address === 'string' || address === null)
          throw new Error('WebSocket ポートを取得できません');
        const eventPromise = new Promise<GitCommandEvent>((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(new Error('dgit イベントが届きません')),
            TEST_TIMEOUT_MS,
          );
          server.once('connection', (socket) => {
            socket.once('message', (data) => {
              clearTimeout(timeout);
              resolve(JSON.parse(data.toString()) as GitCommandEvent);
            });
          });
        });

        const result = await runDgit(
          ['commit', '-m', 'test: count code'],
          `ws://127.0.0.1:${address.port}`,
        );
        const event = await eventPromise;
        const hash = execFileSync('git', ['rev-parse', 'HEAD'], {
          cwd: repo.path,
          encoding: 'utf8',
        }).trim();
        const repositoryPath = execFileSync('git', ['rev-parse', '--show-toplevel'], {
          cwd: repo.path,
          encoding: 'utf8',
        }).trim();

        expect(result.exitCode).toBe(0);
        expect(event).toMatchObject({
          subcommand: 'commit',
          success: true,
          hasCreatedCommit: true,
          repositoryPath,
          commitHash: hash,
          stats: {
            linesAdded: 2,
            linesDeleted: 0,
            filesChanged: 1,
            commitMessage: 'test: count code',
          },
        });
      } finally {
        server.close();
      }
    },
    TEST_TIMEOUT_MS,
  );

  it('演出サーバーがなくても commit できる', async () => {
    repo = createTempRepo();
    writeFileSync(join(repo.path, 'sample.py'), 'first line\n');
    execFileSync('git', ['add', 'sample.py'], { cwd: repo.path });

    const result = await runDgit(['commit', '-m', 'test: offline'], 'ws://127.0.0.1:0');
    const message = execFileSync('git', ['log', '-1', '--format=%s'], {
      cwd: repo.path,
      encoding: 'utf8',
    }).trim();

    expect(result.exitCode).toBe(0);
    expect(message).toBe('test: offline');
  });

  it('commit --dry-run では HEAD が変わらない', async () => {
    repo = createTempRepo();
    writeFileSync(join(repo.path, 'sample.py'), 'first line\n');
    execFileSync('git', ['add', 'sample.py'], { cwd: repo.path });
    execFileSync('git', ['commit', '-qm', 'test: first'], { cwd: repo.path });
    writeFileSync(join(repo.path, 'sample.py'), 'first line\nsecond line\n');
    execFileSync('git', ['add', 'sample.py'], { cwd: repo.path });
    const beforeHead = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repo.path,
      encoding: 'utf8',
    });

    const result = await runDgit(
      ['commit', '--dry-run', '-m', 'test: preview'],
      'ws://127.0.0.1:0',
    );
    const afterHead = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repo.path,
      encoding: 'utf8',
    });

    expect(result.exitCode).toBe(0);
    expect(afterHead).toBe(beforeHead);
  });

  it('Git が失敗した場合は終了コードを引き継ぐ', async () => {
    repo = createTempRepo();

    const result = await runDgit(['this-command-does-not-exist'], 'ws://127.0.0.1:0');

    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('this-command-does-not-exist');
  });
});
