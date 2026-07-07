import { describe, expect, it } from 'vitest';
import {
  messageBubbleBorderRadius,
  messageBubbleMarginTop,
  messageBubbleShape,
  messageShowsAvatar,
  messageShowsTimeByDefault,
} from './messageTimeGroups';

const ME = 'user-a';
const THEM = 'user-b';

function msg(sender: string, iso: string, id = iso) {
  return { id, sender_id: sender, created_at: iso };
}

describe('messageShowsTimeByDefault', () => {
  it('shows time on a lone message', () => {
    const messages = [msg(ME, '2026-07-04T10:00:00.000Z')];
    expect(messageShowsTimeByDefault(messages, 0)).toBe(true);
  });

  it('hides time on earlier messages in a same-sender burst within 5 minutes', () => {
    const messages = [
      msg(ME, '2026-07-04T10:00:00.000Z', '1'),
      msg(ME, '2026-07-04T10:03:00.000Z', '2'),
      msg(ME, '2026-07-04T10:04:30.000Z', '3'),
    ];
    expect(messageShowsTimeByDefault(messages, 0)).toBe(false);
    expect(messageShowsTimeByDefault(messages, 1)).toBe(false);
    expect(messageShowsTimeByDefault(messages, 2)).toBe(true);
  });

  it('shows time when the gap to the next same-sender message exceeds 5 minutes', () => {
    const messages = [
      msg(ME, '2026-07-04T10:00:00.000Z', '1'),
      msg(ME, '2026-07-04T10:06:00.000Z', '2'),
    ];
    expect(messageShowsTimeByDefault(messages, 0)).toBe(true);
    expect(messageShowsTimeByDefault(messages, 1)).toBe(true);
  });

  it('treats a 5-minute gap as still grouped', () => {
    const messages = [
      msg(ME, '2026-07-04T10:00:00.000Z', '1'),
      msg(ME, '2026-07-04T10:05:00.000Z', '2'),
    ];
    expect(messageShowsTimeByDefault(messages, 0)).toBe(false);
    expect(messageShowsTimeByDefault(messages, 1)).toBe(true);
  });

  it('groups only consecutive messages from the same sender', () => {
    const messages = [
      msg(ME, '2026-07-04T10:00:00.000Z', '1'),
      msg(THEM, '2026-07-04T10:01:00.000Z', '2'),
      msg(ME, '2026-07-04T10:02:00.000Z', '3'),
    ];
    expect(messageShowsTimeByDefault(messages, 0)).toBe(true);
    expect(messageShowsTimeByDefault(messages, 1)).toBe(true);
    expect(messageShowsTimeByDefault(messages, 2)).toBe(true);
  });

  it('shows time when the next message is from someone else', () => {
    const messages = [
      msg(ME, '2026-07-04T10:00:00.000Z', '1'),
      msg(THEM, '2026-07-04T10:01:00.000Z', '2'),
    ];
    expect(messageShowsTimeByDefault(messages, 0)).toBe(true);
    expect(messageShowsTimeByDefault(messages, 1)).toBe(true);
  });
});

describe('messageShowsAvatar', () => {
  it('shows avatar only on the last bubble in a same-sender burst', () => {
    const messages = [
      msg(THEM, '2026-07-04T10:00:00.000Z', '1'),
      msg(THEM, '2026-07-04T10:03:00.000Z', '2'),
      msg(THEM, '2026-07-04T10:04:30.000Z', '3'),
    ];
    expect(messageShowsAvatar(messages, 0)).toBe(false);
    expect(messageShowsAvatar(messages, 1)).toBe(false);
    expect(messageShowsAvatar(messages, 2)).toBe(true);
  });
});

describe('messageBubbleShape', () => {
  it('assigns first, middle, last in a burst', () => {
    const messages = [
      msg(ME, '2026-07-04T10:00:00.000Z', '1'),
      msg(ME, '2026-07-04T10:01:00.000Z', '2'),
      msg(ME, '2026-07-04T10:02:00.000Z', '3'),
    ];
    expect(messageBubbleShape(messages, 0)).toBe('first');
    expect(messageBubbleShape(messages, 1)).toBe('middle');
    expect(messageBubbleShape(messages, 2)).toBe('last');
  });

  it('uses single for a lone message', () => {
    expect(messageBubbleShape([msg(ME, '2026-07-04T10:00:00.000Z')], 0)).toBe('single');
  });
});

describe('messageBubbleBorderRadius', () => {
  it('squares off middle bubbles', () => {
    expect(messageBubbleBorderRadius('middle', true)).toEqual({
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    });
  });

  it('flattens the bottom of the first bubble in a burst', () => {
    expect(messageBubbleBorderRadius('first', true)).toMatchObject({
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    });
  });

  it('flattens the top of the last bubble and keeps the tail corner', () => {
    expect(messageBubbleBorderRadius('last', false)).toEqual({
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      borderBottomLeftRadius: 4,
      borderBottomRightRadius: 16,
    });
  });

  it('rounds inner corners on narrow grouped bubbles', () => {
    expect(messageBubbleBorderRadius('middle', true, { innerRounded: true })).toEqual({
      borderTopLeftRadius: 10,
      borderTopRightRadius: 0,
      borderBottomLeftRadius: 10,
      borderBottomRightRadius: 0,
    });
    expect(messageBubbleBorderRadius('first', false, { innerRounded: true })).toMatchObject({
      borderBottomRightRadius: 10,
    });
  });
});

describe('messageBubbleMarginTop', () => {
  it('uses a tighter gap inside a burst', () => {
    const messages = [
      msg(ME, '2026-07-04T10:00:00.000Z', '1'),
      msg(ME, '2026-07-04T10:01:00.000Z', '2'),
    ];
    expect(messageBubbleMarginTop(messages, 0)).toBe('');
    expect(messageBubbleMarginTop(messages, 1)).toBe('mt-1');
  });

  it('keeps normal gap between separate senders', () => {
    const messages = [
      msg(ME, '2026-07-04T10:00:00.000Z', '1'),
      msg(THEM, '2026-07-04T10:01:00.000Z', '2'),
    ];
    expect(messageBubbleMarginTop(messages, 1)).toBe('mt-2');
  });
});
