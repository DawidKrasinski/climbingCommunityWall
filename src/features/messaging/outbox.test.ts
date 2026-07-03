import { describe, it, expect, beforeEach } from 'vitest';
import { MessageOutbox, type KeyValueStore, type OutboxMessage } from './outbox';

class MemoryStore implements KeyValueStore {
  map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
}

function msg(overrides: Partial<OutboxMessage> = {}): Omit<OutboxMessage, 'status' | 'attempts'> {
  return {
    clientId: overrides.clientId ?? 'c1',
    conversationId: 'conv1',
    senderId: 'me',
    body: 'hello',
    createdAt: '2026-06-25T00:00:00Z',
  };
}

describe('MessageOutbox', () => {
  let store: MemoryStore;
  let outbox: MessageOutbox;
  beforeEach(() => {
    store = new MemoryStore();
    outbox = new MessageOutbox(store);
  });

  it('enqueues messages', () => {
    outbox.enqueue(msg());
    expect(outbox.list()).toHaveLength(1);
    expect(outbox.list()[0].status).toBe('pending');
  });

  it('dedupes by clientId (double-click safe)', () => {
    outbox.enqueue(msg({ clientId: 'dup' }));
    outbox.enqueue(msg({ clientId: 'dup' }));
    expect(outbox.list()).toHaveLength(1);
  });

  it('flushes pending messages and removes the sent ones', async () => {
    outbox.enqueue(msg({ clientId: 'a' }));
    outbox.enqueue(msg({ clientId: 'b' }));
    const result = await outbox.flush(async () => {});
    expect(result.sent).toBe(2);
    expect(outbox.pending()).toHaveLength(0);
  });

  it('keeps failed messages for retry and counts attempts', async () => {
    outbox.enqueue(msg({ clientId: 'x' }));
    const result = await outbox.flush(async () => {
      throw new Error('offline');
    });
    expect(result.failed).toBe(1);
    expect(outbox.pending()).toHaveLength(1);
    expect(outbox.list()[0].attempts).toBe(1);
  });

  it('marks messages failed after MAX_ATTEMPTS', async () => {
    outbox.enqueue(msg({ clientId: 'y' }));
    for (let i = 0; i < 5; i++) {
      await outbox.flush(async () => {
        throw new Error('offline');
      });
    }
    expect(outbox.list()[0].status).toBe('failed');
  });

  it('survives corrupted storage gracefully', () => {
    store.setItem('cwc.outbox.v1', '{not valid json');
    expect(outbox.list()).toEqual([]);
  });

  it('replays queued messages once connectivity returns (offline -> online)', async () => {
    outbox.enqueue(msg({ clientId: 'q1' }));
    // First flush fails (offline)
    await outbox.flush(async () => {
      throw new Error('offline');
    });
    expect(outbox.pending()).toHaveLength(1);
    // Second flush succeeds (back online)
    const r = await outbox.flush(async () => {});
    expect(r.sent).toBe(1);
    expect(outbox.pending()).toHaveLength(0);
  });
});
