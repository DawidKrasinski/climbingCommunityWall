/**
 * iMessage-style message bubble grouping and border radii.
 * Messages from the same sender within {@link MESSAGE_TIME_GROUP_MS} merge visually.
 *
 * @see docs/messaging.md
 */

/** Max gap (ms) between consecutive same-sender messages to stay in one burst. */
export const MESSAGE_TIME_GROUP_MS = 5 * 60 * 1000;

export interface ChatMessageLike {
  id: string;
  sender_id: string;
  created_at: string;
}

export type MessageBubbleShape = 'single' | 'first' | 'middle' | 'last';

function gapToNextMs(
  messages: readonly ChatMessageLike[],
  index: number,
): number | null {
  const current = messages[index];
  const next = messages[index + 1];
  if (!next || next.sender_id !== current.sender_id) return null;
  return new Date(next.created_at).getTime() - new Date(current.created_at).getTime();
}

function gapFromPreviousMs(
  messages: readonly ChatMessageLike[],
  index: number,
): number | null {
  if (index === 0) return null;
  const current = messages[index];
  const prev = messages[index - 1];
  if (prev.sender_id !== current.sender_id) return null;
  return new Date(current.created_at).getTime() - new Date(prev.created_at).getTime();
}

export function isGroupedWithNext(
  messages: readonly ChatMessageLike[],
  index: number,
  groupWindowMs = MESSAGE_TIME_GROUP_MS,
): boolean {
  const gap = gapToNextMs(messages, index);
  return gap != null && gap <= groupWindowMs;
}

export function isGroupedWithPrevious(
  messages: readonly ChatMessageLike[],
  index: number,
  groupWindowMs = MESSAGE_TIME_GROUP_MS,
): boolean {
  const gap = gapFromPreviousMs(messages, index);
  return gap != null && gap <= groupWindowMs;
}

/** Visual role of a bubble inside a same-sender burst. */
export function messageBubbleShape(
  messages: readonly ChatMessageLike[],
  index: number,
  groupWindowMs = MESSAGE_TIME_GROUP_MS,
): MessageBubbleShape {
  const withPrev = isGroupedWithPrevious(messages, index, groupWindowMs);
  const withNext = isGroupedWithNext(messages, index, groupWindowMs);
  if (!withPrev && !withNext) return 'single';
  if (!withPrev && withNext) return 'first';
  if (withPrev && withNext) return 'middle';
  return 'last';
}

const BUBBLE_RADIUS_PX = 16;
const BUBBLE_TAIL_RADIUS_PX = 4;
const BUBBLE_INNER_RADIUS_PX = 10;

export interface MessageBubbleRadiusOptions {
  /** When the bubble is narrower than its row, round the inner-facing corners in a group. */
  innerRounded?: boolean;
}

/** Border radii so stacked bubbles read as one block (iMessage-style). */
export function messageBubbleBorderRadius(
  shape: MessageBubbleShape,
  mine: boolean,
  options: MessageBubbleRadiusOptions = {},
): {
  borderTopLeftRadius: number;
  borderTopRightRadius: number;
  borderBottomLeftRadius: number;
  borderBottomRightRadius: number;
} {
  const r = BUBBLE_RADIUS_PX;
  const tail = BUBBLE_TAIL_RADIUS_PX;
  const inner = options.innerRounded ? BUBBLE_INNER_RADIUS_PX : 0;

  if (mine) {
    switch (shape) {
      case 'single':
        return { borderTopLeftRadius: r, borderTopRightRadius: r, borderBottomLeftRadius: r, borderBottomRightRadius: tail };
      case 'first':
        return {
          borderTopLeftRadius: r,
          borderTopRightRadius: r,
          borderBottomLeftRadius: inner,
          borderBottomRightRadius: 0,
        };
      case 'middle':
        return {
          borderTopLeftRadius: inner,
          borderTopRightRadius: 0,
          borderBottomLeftRadius: inner,
          borderBottomRightRadius: 0,
        };
      case 'last':
        return {
          borderTopLeftRadius: inner,
          borderTopRightRadius: 0,
          borderBottomLeftRadius: r,
          borderBottomRightRadius: tail,
        };
    }
  }

  switch (shape) {
    case 'single':
      return { borderTopLeftRadius: r, borderTopRightRadius: r, borderBottomLeftRadius: tail, borderBottomRightRadius: r };
    case 'first':
      return {
        borderTopLeftRadius: r,
        borderTopRightRadius: r,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: inner,
      };
    case 'middle':
      return {
        borderTopLeftRadius: 0,
        borderTopRightRadius: inner,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: inner,
      };
    case 'last':
      return {
        borderTopLeftRadius: 0,
        borderTopRightRadius: inner,
        borderBottomLeftRadius: tail,
        borderBottomRightRadius: r,
      };
  }
}

/** Tighter vertical gap between bubbles in the same burst. */
export function messageBubbleMarginTop(
  messages: readonly ChatMessageLike[],
  index: number,
  groupWindowMs = MESSAGE_TIME_GROUP_MS,
): 'mt-2' | 'mt-1' | '' {
  if (index === 0) return '';
  return isGroupedWithPrevious(messages, index, groupWindowMs) ? 'mt-1' : 'mt-2';
}

/** Avatar appears beside the last bubble in a same-sender burst (group chats). */
export function messageShowsAvatar(
  messages: readonly ChatMessageLike[],
  index: number,
  groupWindowMs = MESSAGE_TIME_GROUP_MS,
): boolean {
  return !isGroupedWithNext(messages, index, groupWindowMs);
}

/** Whether the timestamp should be visible by default under this bubble. */
export function messageShowsTimeByDefault(
  messages: readonly ChatMessageLike[],
  index: number,
  groupWindowMs = MESSAGE_TIME_GROUP_MS,
): boolean {
  return !isGroupedWithNext(messages, index, groupWindowMs);
}
