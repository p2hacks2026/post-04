import { once } from 'node:events';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GitCommandEvent } from '@dgit/shared';
import WebSocket, { type WebSocketServer } from 'ws';
import { IPC_CHANNELS } from '../src/main/ipc/channels';
import { setPendingPush } from '../src/main/services/physicalPush';
import { sendReadyToArduino } from '../src/main/services/serialBridge';
import { startEffectServer, stopEffectServer } from '../src/main/services/effectServer';
import { sendToOverlay } from '../src/main/window';

const mocks = vi.hoisted(() => ({
  sendToOverlay: vi.fn(),
  sendReadyToArduino: vi.fn(),
  setPendingPush: vi.fn(),
}));

vi.mock('../src/main/constants/effectServerConfig', () => ({
  EFFECT_SERVER_HOST: '127.0.0.1',
  EFFECT_SERVER_PORT: 0,
}));
vi.mock('../src/main/window', () => ({ sendToOverlay: mocks.sendToOverlay }));
vi.mock('../src/main/services/serialBridge', () => ({
  sendReadyToArduino: mocks.sendReadyToArduino,
}));
vi.mock('../src/main/services/physicalPush', () => ({
  setPendingPush: mocks.setPendingPush,
}));

let server: WebSocketServer;

async function sendMessage(data: string): Promise<void> {
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('WebSocket port is unavailable');

  const socket = new WebSocket(`ws://127.0.0.1:${address.port}`);
  await once(socket, 'open');
  await new Promise<void>((resolve, reject) => {
    socket.send(data, (error) => (error ? reject(error) : resolve()));
  });
  const closed = once(socket, 'close');
  socket.close();
  await closed;
}

function commitEvent(overrides: Partial<GitCommandEvent> = {}): GitCommandEvent {
  return {
    subcommand: 'commit',
    success: true,
    hasCreatedCommit: true,
    repositoryPath: 'C:\\repos\\demo',
    commitHash: 'abc123',
    stats: { linesAdded: 1, linesDeleted: 0, filesChanged: 1, branchName: 'main' },
    ...overrides,
  };
}

beforeEach(async () => {
  vi.clearAllMocks();
  server = startEffectServer(0);
  await once(server, 'listening');
});

afterEach(async () => {
  const closed = once(server, 'close');
  stopEffectServer();
  await closed;
  vi.restoreAllMocks();
});

describe('effectServer', () => {
  it('コミットイベントを画面へ送り、物理push対象を登録して READY を送る', async () => {
    const event = commitEvent();
    await sendMessage(JSON.stringify(event));

    expect(sendToOverlay).toHaveBeenCalledExactlyOnceWith(IPC_CHANNELS.GIT_COMMAND_EVENT, event);
    expect(setPendingPush).toHaveBeenCalledExactlyOnceWith({
      repositoryPath: event.repositoryPath,
      branchName: event.stats.branchName,
      commitHash: event.commitHash,
    });
    expect(sendReadyToArduino).toHaveBeenCalledOnce();
    expect(vi.mocked(setPendingPush).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(sendReadyToArduino).mock.invocationCallOrder[0],
    );
  });

  it('dry-runや失敗イベントでは画面へ送り、push対象は登録しない', async () => {
    const events = [commitEvent({ hasCreatedCommit: false }), commitEvent({ success: false })];

    for (const event of events) await sendMessage(JSON.stringify(event));

    expect(sendToOverlay).toHaveBeenCalledTimes(events.length);
    expect(setPendingPush).not.toHaveBeenCalled();
    expect(sendReadyToArduino).not.toHaveBeenCalled();
  });

  it.each([
    ['リポジトリパス', { repositoryPath: '' }],
    ['コミットハッシュ', { commitHash: '' }],
    ['ブランチ名', { stats: { linesAdded: 1, linesDeleted: 0, filesChanged: 1 } }],
  ])('%sがないイベントではpush対象を登録しない', async (_label, overrides) => {
    await sendMessage(JSON.stringify(commitEvent(overrides)));

    expect(sendToOverlay).toHaveBeenCalledOnce();
    expect(setPendingPush).not.toHaveBeenCalled();
    expect(sendReadyToArduino).not.toHaveBeenCalled();
  });

  it('JSONとして読めないメッセージを無視する', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await sendMessage('{invalid json');

    expect(warning).toHaveBeenCalledOnce();
    expect(sendToOverlay).not.toHaveBeenCalled();
    expect(setPendingPush).not.toHaveBeenCalled();
    expect(sendReadyToArduino).not.toHaveBeenCalled();

    warning.mockRestore();
  });

  it('statsがないイベントを無視する', async () => {
    await sendMessage(JSON.stringify({ subcommand: 'commit', success: true, stats: null }));

    expect(sendToOverlay).not.toHaveBeenCalled();
    expect(setPendingPush).not.toHaveBeenCalled();
    expect(sendReadyToArduino).not.toHaveBeenCalled();
  });
});
