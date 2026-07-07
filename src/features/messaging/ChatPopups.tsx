import { useChatPopups } from './ChatPopupContext';
import { ChatView } from './ChatView';

/**
 * Facebook-style floating chat windows, docked bottom-right and growing left.
 * They sit visually between the page panel and the messages rail.
 * Desktop only — on mobile, conversations open as a full route instead.
 */
export function ChatPopups() {
  const { popups, closeConversation } = useChatPopups();

  if (popups.length === 0) return null;

  return (
    <div className="hidden lg:flex fixed bottom-0 right-[21rem] z-40 items-end gap-3 pr-2">
      {popups.map((conversationId) => (
        <div
          key={conversationId}
          className="w-80 h-[26rem] flex flex-col rounded-t-xl overflow-hidden border border-border border-b-0 bg-card shadow-2xl"
        >
          <ChatView
            conversationId={conversationId}
            variant="popup"
            onClose={() => closeConversation(conversationId)}
          />
        </div>
      ))}
    </div>
  );
}
