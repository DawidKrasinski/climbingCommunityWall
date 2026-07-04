import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Send, Shield, Mountain, X, Minus } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { Spinner } from '@/components/shared/EmptyState';
import { timeOfDay } from '@/lib/format';
import {
  messageBubbleBorderRadius,
  messageBubbleMarginTop,
  messageBubbleShape,
  messageShowsTimeByDefault,
} from '@/lib/messaging/messageTimeGroups';
import { useAuth } from '@/features/auth/AuthProvider';
import type { Message } from '@/lib/supabase/database.types';
import { useConversationContext } from './queries';
import { useChatThread } from './useChatThread';
import { useChatPopups } from './ChatPopupContext';

interface ChatViewProps {
  conversationId: string;
  variant?: 'full' | 'popup';
  onClose?: () => void;
  onMinimize?: () => void;
}

export function ChatView({
  conversationId,
  variant = 'full',
  onClose,
  onMinimize,
}: ChatViewProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { focusConversation, markReadOnOpen, consumeMarkReadOnOpen } = useChatPopups();
  const isPopup = variant === 'popup';
  const { data: ctx, isLoading } = useConversationContext(conversationId, userId);
  const { messages, send, markRead } = useChatThread(conversationId, { autoMarkRead: !isPopup });
  const engagedRef = useRef(false);

  const [input, setInput] = useState('');
  const [revealedTimes, setRevealedTimes] = useState<Set<string>>(() => new Set());
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRevealedTimes(new Set());
  }, [conversationId]);

  const engageWithChat = () => {
    engagedRef.current = true;
    void markRead();
  };

  // User explicitly opened from the messages rail or toast.
  useEffect(() => {
    if (!isPopup || markReadOnOpen !== conversationId) return;
    if (consumeMarkReadOnOpen(conversationId)) {
      engagedRef.current = true;
      void markRead();
    }
  }, [isPopup, markReadOnOpen, conversationId, consumeMarkReadOnOpen, markRead]);

  // While actively engaged in a popup, new messages also count as read.
  useEffect(() => {
    if (!isPopup || !engagedRef.current) return;
    void markRead();
  }, [isPopup, messages.length, markRead]);

  const scrollToBottom = (behavior: ScrollBehavior = 'auto') => {
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (!el) return;
      el.scrollTo({ top: el.scrollHeight, behavior });
    });
  };

  useEffect(() => {
    scrollToBottom('auto');
  }, [conversationId]);

  useEffect(() => {
    if (messages.length === 0) return;
    scrollToBottom('smooth');
  }, [messages.length, messages[messages.length - 1]?.id]);

  function submit(text: string) {
    void send(text);
    setInput('');
  }

  if (isLoading || !ctx) {
    return (
      <div className="flex flex-col h-full">
        {!isPopup && (
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
            <button onClick={() => navigate('/messages')} className="text-muted-foreground">
              <ArrowLeft size={20} />
            </button>
          </div>
        )}
        <Spinner />
      </div>
    );
  }

  const other = ctx.other;
  const showQuickChat = !isPopup && messages.length === 0;
  const quick = [
    t('messages.quick.hello'),
    t('messages.quick.howAreYou'),
    t('messages.quick.climb'),
    t('messages.quick.niceToMeet'),
  ];

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div
        className="flex items-center gap-2.5 px-3 py-2.5 border-b border-border flex-shrink-0 bg-card"
        onPointerDown={isPopup ? () => focusConversation(conversationId) : undefined}
      >
        {isPopup ? (
          <button
            type="button"
            onClick={() => other && navigate(`/profile/${other.id}`)}
            className="flex-shrink-0 rounded-full active:opacity-80"
            aria-label={other?.name}
          >
            <Avatar name={other?.name ?? '?'} color={other?.avatar_color ?? '#333'} size="sm" />
          </button>
        ) : (
          <button
            onClick={() => navigate('/messages')}
            className="text-muted-foreground p-1 flex-shrink-0"
            aria-label={t('common.back')}
          >
            <ArrowLeft size={20} />
          </button>
        )}
        {other && (
          <>
            {!isPopup && (
              <button
                type="button"
                onClick={() => navigate(`/profile/${other.id}`)}
                className="flex-shrink-0 rounded-full active:opacity-80"
                aria-label={other.name}
              >
                <Avatar name={other.name} color={other.avatar_color} size="sm" />
              </button>
            )}
            <button
              className="flex-1 min-w-0 text-left"
              onClick={() => navigate(`/profile/${other.id}`)}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm truncate leading-tight">{other.name}</span>
                {other.verified && <Shield size={10} className="text-green-400 flex-shrink-0" />}
              </div>
              {!isPopup && other.location && (
                <span className="text-[11px] text-muted-foreground truncate block leading-tight">
                  {other.location}
                </span>
              )}
            </button>
            {!isPopup && (
              <button
                onClick={() => navigate(`/climbs/new?with=${other.id}`)}
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border border-primary/30 bg-primary/10 text-primary active:opacity-80"
                aria-label={t('messages.logClimb')}
              >
                <Mountain size={15} />
              </button>
            )}
          </>
        )}
        {isPopup && (
          <div className="flex items-center gap-0.5 ml-1">
            {onMinimize && (
              <button
                onClick={onMinimize}
                className="w-6 h-6 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground"
                aria-label="minimize"
              >
                <Minus size={15} />
              </button>
            )}
            {onClose && (
              <button
                onClick={onClose}
                className="w-6 h-6 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground"
                aria-label={t('common.close')}
              >
                <X size={15} />
              </button>
            )}
          </div>
        )}
      </div>

      {ctx.requestLabel && !isPopup && (
        <div className="mx-4 my-2.5 flex items-center gap-2 p-2.5 rounded-xl bg-primary/10 border border-primary/20 flex-shrink-0">
          <Mountain size={12} className="text-primary flex-shrink-0" />
          <p className="text-[11px] text-muted-foreground flex-1 min-w-0">
            {t('messages.replyingTo')}:{' '}
            <span className="text-primary font-semibold">{ctx.requestLabel}</span>
          </p>
        </div>
      )}

      {/* Messages */}
      <div
        ref={scrollRef}
        onPointerDown={isPopup ? engageWithChat : undefined}
        className="flex-1 overflow-y-auto px-3 py-2 min-h-0"
      >
        {messages.map((msg, index) => (
          <ChatMessageRow
            key={msg.id}
            msg={msg}
            index={index}
            messages={messages}
            userId={userId}
            language={i18n.language}
            revealedTimes={revealedTimes}
            onToggleTime={(id, showByDefault) => {
              if (showByDefault) return;
              setRevealedTimes((prev) => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              });
            }}
          />
        ))}
      </div>

      {showQuickChat && (
        <div className="px-4 pb-2 flex gap-2 overflow-x-auto flex-shrink-0 scrollbar-hide">
          {quick.map((q) => (
            <button
              key={q}
              onClick={() => submit(q)}
              className="flex-shrink-0 px-3 py-1.5 rounded-full border border-border bg-card text-[11px] text-muted-foreground whitespace-nowrap"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-border flex-shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={isPopup ? engageWithChat : undefined}
          onKeyDown={(e) => e.key === 'Enter' && submit(input)}
          placeholder={t('messages.placeholder')}
          className="flex-1 bg-muted rounded-full px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none border border-border focus:border-primary/50"
        />
        <button
          onClick={() => submit(input)}
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-opacity active:opacity-75"
          style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
        >
          <Send size={15} className="text-white" />
        </button>
      </div>
    </div>
  );
}

function ChatMessageRow({
  msg,
  index,
  messages,
  userId,
  language,
  revealedTimes,
  onToggleTime,
}: {
  msg: Message;
  index: number;
  messages: Message[];
  userId: string | null;
  language: string;
  revealedTimes: Set<string>;
  onToggleTime: (id: string, showByDefault: boolean) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLButtonElement>(null);
  const [fullWidth, setFullWidth] = useState(false);

  const mine = msg.sender_id === userId;
  const shape = messageBubbleShape(messages, index);
  const marginTop = messageBubbleMarginTop(messages, index);
  const showTimeByDefault = messageShowsTimeByDefault(messages, index);
  const showTime = showTimeByDefault || revealedTimes.has(msg.id);
  const innerRounded = shape !== 'single' && !fullWidth;
  const radii = messageBubbleBorderRadius(shape, mine, { innerRounded });

  useLayoutEffect(() => {
    const row = rowRef.current;
    const bubble = bubbleRef.current;
    if (!row || !bubble) return;

    const measure = () => {
      setFullWidth(bubble.offsetWidth >= row.clientWidth - 2);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(bubble);
    return () => observer.disconnect();
  }, [msg.body, shape]);

  return (
    <div
      ref={rowRef}
      className={`flex flex-col max-w-[80%] ${marginTop} ${mine ? 'ml-auto items-end' : 'items-start'}`}
    >
      <button
        ref={bubbleRef}
        type="button"
        onClick={() => onToggleTime(msg.id, showTimeByDefault)}
        className={`px-3 py-1.5 max-w-full min-w-0 text-left ${showTimeByDefault ? '' : 'cursor-pointer'}`}
        style={{
          ...(mine
            ? { background: 'linear-gradient(135deg,#f07030,#d95e20)' }
            : { background: 'var(--muted)' }),
          ...radii,
        }}
      >
        <p
          className="text-sm leading-relaxed break-words whitespace-pre-wrap"
          style={{ color: mine ? '#fff' : 'var(--foreground)' }}
        >
          {msg.body}
        </p>
      </button>
      {showTime && (
        <span className="text-[10px] text-muted-foreground mt-0.5 px-1">
          {timeOfDay(msg.created_at, language)}
        </span>
      )}
    </div>
  );
}
