// Offline-tolerant message outbox.
//
// Messages are queued locally with a stable client_id (idempotency key). The
// same client_id is sent to the server, where a unique index dedupes retries —
// so double-clicks, offline replays and network retries can never create
// duplicate messages. Pure and storage-injectable for testing.
//
// @see docs/messaging.md

export interface OutboxMessage {
  clientId: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  status: 'pending' | 'sent' | 'failed';
  attempts: number;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const STORAGE_KEY = 'cwc.outbox.v1';
const MAX_ATTEMPTS = 5;

export class MessageOutbox {
  constructor(private store: KeyValueStore = localStorage) {}

  list(): OutboxMessage[] {
    try {
      const raw = this.store.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? (parsed as OutboxMessage[]) : [];
    } catch {
      return [];
    }
  }

  private save(items: OutboxMessage[]) {
    this.store.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  /** Enqueue a message. De-dupes by clientId so retries don't pile up. */
  enqueue(msg: Omit<OutboxMessage, 'status' | 'attempts'>): OutboxMessage[] {
    const items = this.list();
    if (items.some((m) => m.clientId === msg.clientId)) return items;
    items.push({ ...msg, status: 'pending', attempts: 0 });
    this.save(items);
    return items;
  }

  pending(): OutboxMessage[] {
    return this.list().filter((m) => m.status !== 'sent');
  }

  remove(clientId: string) {
    this.save(this.list().filter((m) => m.clientId !== clientId));
  }

  /**
   * Attempt to send every non-sent message via `send`. Successful sends are
   * removed; failures are kept (until MAX_ATTEMPTS) for the next flush.
   * Returns the count of successfully flushed messages.
   */
  async flush(
    send: (m: OutboxMessage) => Promise<void>,
  ): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;
    for (const msg of this.pending()) {
      try {
        await send(msg);
        this.remove(msg.clientId);
        sent += 1;
      } catch {
        failed += 1;
        const items = this.list().map((m) =>
          m.clientId === msg.clientId
            ? {
                ...m,
                attempts: m.attempts + 1,
                status: (m.attempts + 1 >= MAX_ATTEMPTS ? 'failed' : 'pending') as
                  | 'pending'
                  | 'failed',
              }
            : m,
        );
        this.save(items);
      }
    }
    return { sent, failed };
  }
}

export function newClientId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'cid-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
