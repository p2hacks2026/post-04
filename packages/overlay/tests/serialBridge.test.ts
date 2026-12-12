import { EventEmitter } from 'node:events';
import { SerialPort } from 'serialport';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PendingPush } from '../src/main/services/physicalPush';
import { isPushTargetCurrent, takePendingPush } from '../src/main/services/physicalPush';
import { runDgitPush } from '../src/main/services/dgitRunner';
import {
  sendReadyToArduino,
  startSerialBridge,
  stopSerialBridge,
} from '../src/main/services/serialBridge';

interface TestSerialPort extends EventEmitter {
  isOpen: boolean;
  parser: EventEmitter;
  writes: string[];
}

const push: PendingPush = {
  repositoryPath: '/tmp/dgit-test-repo',
  branchName: 'main',
  commitHash: 'abc123',
};

vi.mock('../src/main/constants/serialConfig', () => ({
  SERIAL_PORT_PATH: '/dev/dgit-test',
  SERIAL_BAUD_RATE: 9600,
}));

vi.mock('../src/main/services/physicalPush', () => ({
  takePendingPush: vi.fn(),
  isPushTargetCurrent: vi.fn(),
}));

vi.mock('../src/main/services/dgitRunner', () => ({ runDgitPush: vi.fn() }));

vi.mock('serialport', async () => {
  const { EventEmitter } = await import('node:events');

  class MockSerialPort extends EventEmitter {
    static lastInstance: MockSerialPort;
    isOpen = false;
    parser = new EventEmitter();
    writes: string[] = [];

    constructor() {
      super();
      MockSerialPort.lastInstance = this;
    }

    pipe(parser: EventEmitter): EventEmitter {
      this.parser = parser;
      return parser;
    }

    open(callback: (error: Error | null) => void): void {
      this.isOpen = true;
      callback(null);
    }

    write(command: string, callback: (error: Error | null) => void): void {
      this.writes.push(command);
      callback(null);
    }

    close(callback: (error: Error | null) => void): void {
      this.isOpen = false;
      callback(null);
    }
  }

  return { SerialPort: MockSerialPort, ReadlineParser: EventEmitter };
});

function currentPort(): TestSerialPort {
  return (SerialPort as unknown as { lastInstance: TestSerialPort }).lastInstance;
}

beforeEach(() => {
  vi.clearAllMocks();
  startSerialBridge();
});

afterEach(() => stopSerialBridge());

describe('serialBridge', () => {
  it('接続中の Arduino に READY と改行を送る', () => {
    sendReadyToArduino();

    expect(currentPort().writes).toEqual(['READY\n']);
  });

  it('PUSHED の受信時に待機中の対象を一度だけ push する', () => {
    vi.mocked(takePendingPush).mockReturnValueOnce(push).mockReturnValue(null);
    vi.mocked(isPushTargetCurrent).mockReturnValue(true);

    currentPort().parser.emit('data', 'PUSHED\r');
    expect(runDgitPush).toHaveBeenCalledExactlyOnceWith(push);

    currentPort().parser.emit('data', 'Finished');
    currentPort().parser.emit('data', 'PUSHED');

    expect(runDgitPush).toHaveBeenCalledExactlyOnceWith(push);
  });

  it('別のメッセージや古い対象は push しない', () => {
    vi.mocked(takePendingPush).mockReturnValue(push);
    vi.mocked(isPushTargetCurrent).mockReturnValue(false);

    currentPort().parser.emit('data', 'READY');
    currentPort().parser.emit('data', 'PUSHED');

    expect(takePendingPush).toHaveBeenCalledTimes(1);
    expect(runDgitPush).not.toHaveBeenCalled();
  });

  it('待機中の対象がない場合は push しない', () => {
    vi.mocked(takePendingPush).mockReturnValue(null);

    currentPort().parser.emit('data', 'PUSHED');

    expect(isPushTargetCurrent).not.toHaveBeenCalled();
    expect(runDgitPush).not.toHaveBeenCalled();
  });

  it('シリアルポート未接続時は READY を書き込まない', () => {
    currentPort().isOpen = false;

    sendReadyToArduino();

    expect(currentPort().writes).toEqual([]);
  });
});
