import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTempRepo, type TempRepo } from '../../cli/tests/helpers/tempRepo';
import {
  isPushTargetCurrent,
  setPendingPush,
  takePendingPush,
  type PendingPush,
} from '../src/main/services/physicalPush';

let repo: TempRepo;

function makeCommittedPush(): PendingPush {
  repo = createTempRepo();
  writeFileSync(join(repo.path, 'sample.py'), 'first line\n');
  execFileSync('git', ['add', 'sample.py'], { cwd: repo.path });
  execFileSync('git', ['commit', '-qm', 'test: first'], { cwd: repo.path });

  return {
    repositoryPath: repo.path,
    branchName: execFileSync('git', ['branch', '--show-current'], {
      cwd: repo.path,
      encoding: 'utf8',
    }).trim(),
    commitHash: execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: repo.path,
      encoding: 'utf8',
    }).trim(),
  };
}

beforeEach(() => takePendingPush());
afterEach(() => {
  takePendingPush();
  repo?.cleanup();
});

describe('physicalPush', () => {
  it('待機中の push は一度だけ取り出せる', () => {
    const push = makeCommittedPush();
    setPendingPush(push);

    expect(takePendingPush()).toEqual(push);
    expect(takePendingPush()).toBeNull();
  });

  it('ブランチと HEAD が変わらなければ対象を有効とみなす', () => {
    const push = makeCommittedPush();

    expect(isPushTargetCurrent(push)).toBe(true);
  });

  it('待機後に別コミットを作った場合は push を拒否する', () => {
    const push = makeCommittedPush();
    writeFileSync(join(repo.path, 'sample.py'), 'changed line\n');
    execFileSync('git', ['add', 'sample.py'], { cwd: repo.path });
    execFileSync('git', ['commit', '-qm', 'test: second'], { cwd: repo.path });

    expect(isPushTargetCurrent(push)).toBe(false);
  });

  it('HEAD が同じでもブランチが変わった場合は push を拒否する', () => {
    const push = makeCommittedPush();
    execFileSync('git', ['switch', '-c', 'test-other-branch'], { cwd: repo.path });

    expect(isPushTargetCurrent(push)).toBe(false);
  });

  it('リポジトリがなくなった場合は push を拒否する', () => {
    const push = makeCommittedPush();
    repo.cleanup();

    expect(isPushTargetCurrent(push)).toBe(false);
  });
});
