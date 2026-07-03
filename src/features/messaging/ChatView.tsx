import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Send, Shield, Mountain, X, Minus } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { TrustScore } from '@/components/shared/TrustScore';
import { Spinner } from '@/components/shared/EmptyState';
import { timeOfDay } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { useConversationContext } from './queries';
import { useChatThread } from './useChatThread';

interface ChatViewProps {
  conversationId: string;
  variant?: 'full' | 'popup';
  onClose?: () => void;
  onMinimize?: () => void;
}

export function ChatView({ conversationId, variant = 'full', onClose, onMinimize }: ChatViewProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { data: ctx, isLoading } = useConversationContext(conversationId, userId);
  const { messages, send } = useChatThread(conversationId);

  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const isPopup = variant === 'popup';

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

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
  const quick = [
    t('messages.quick.interested'),
    t('messages.quick.grade'),
    t('messages.quick.gear'),
    t('messages.quick.when'),
  ];

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-border flex-shrink-0 bg-card">
        {isPopup ? (
          <Avatar name={other?.name ?? '?'} color={other?.avatar_color ?? '#333'} size="sm" />
        ) : (
          <button onClick={() => navigate('/messages')} className="text-muted-foreground p-0.5">
            <ArrowLeft size={20} />
          </button>
        )}
        {other && (
          <>
            {!isPopup && <Avatar name={other.name} color={other.avatar_color} size="sm" />}
            <button
              className="flex-1 min-w-0 text-left"
              onClick={() => navigate(`/profile/${other.id}`)}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm truncate">{other.name}</span>
                {other.verified && <Shield size={10} className="text-green-400 flex-shrink-0" />}
              </div>
              {!isPopup && (
                <span className="text-[11px] text-muted-foreground">{other.location}</span>
              )}
            </button>
            {!isPopup && (
              <button
                onClick={() => navigate(`/climbs/new?with=${other.id}`)}
                className="flex items-center gap-1 text-[11px] text-primary font-semibold mr-1"
              >
                <Mountain size={12} />
                {t('messages.logClimb')}
              </button>
            )}
            <TrustScore score={other.trust_score} size="sm" />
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
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-2 min-h-0">
        {messages.map((msg) => {
          const mine = msg.sender_id === userId;
          return (
            <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className="max-w-[80%] rounded-2xl px-3 py-1.5"
                style={
                  mine
                    ? { background: 'linear-gradient(135deg,#f07030,#d95e20)', borderBottomRightRadius: 4 }
                    : { background: 'var(--muted)', borderBottomLeftRadius: 4 }
                }
              >
                <p className="text-sm leading-relaxed" style={{ color: mine ? '#fff' : 'var(--foreground)' }}>
                  {msg.body}
                </p>
                <span
                  className="text-[10px] mt-0.5 block"
                  style={{ color: mine ? 'rgba(255,255,255,0.55)' : 'var(--muted-foreground)' }}
                >
                  {timeOfDay(msg.created_at, i18n.language)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {!isPopup && (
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
