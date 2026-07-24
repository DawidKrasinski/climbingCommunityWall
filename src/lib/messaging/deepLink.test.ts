import { describe, expect, it } from 'vitest';
import { messageConversationPath, parseMessagePath } from './deepLink';

describe('messageConversationPath', () => {
  it('builds message deep links', () => {
    const id = '11111111-1111-1111-1111-111111111111';
    expect(messageConversationPath(id)).toBe(`/messages/${id}`);
  });
});

describe('parseMessagePath', () => {
  it('parses conversation ids from message links', () => {
    const id = '11111111-1111-1111-1111-111111111111';
    expect(parseMessagePath(`/messages/${id}`)).toBe(id);
  });

  it('returns null for other paths', () => {
    expect(parseMessagePath('/feed')).toBeNull();
  });
});
