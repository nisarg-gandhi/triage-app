import { useState } from 'react';
import ticketService from '../services/ticketService';
import Button from './Button';
import { formatDate } from '../utils/formatDate';
import { showToast } from '../utils/toast';

const MAX_REPLY_LENGTH = 5000; // same limit as the backend

/**
 * DraftResponseBox
 *
 * Props:
 *  - ticket        {Object}   Full ticket object (needs ai_draft_response, agent_reply, agent_reply_at, id)
 *  - canReply      {boolean}  Whether the current user is allowed to send a reply
 *  - onReplySent   {Function} Called with the updated ticket after a successful send
 */
export default function DraftResponseBox({ ticket, canReply = false, onReplySent }) {
  const draftResponse = ticket?.ai_draft_response;
  const [copied, setCopied] = useState(false);
  const [replyText, setReplyText] = useState(draftResponse || '');
  const [isSending, setIsSending] = useState(false);

  const handleCopy = () => {
    if (replyText) {
      navigator.clipboard.writeText(replyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSend = async () => {
    if (!replyText.trim() || isSending) return;
    setIsSending(true);
    try {
      const updated = await ticketService.sendTicketReply(ticket.id, replyText);
      showToast('Reply sent to customer', 'success');
      onReplySent?.(updated);
    } catch (err) {
      showToast(err.message || 'Failed to send reply', 'error');
    } finally {
      setIsSending(false);
    }
  };

  if (!draftResponse) {
    return (
      <section aria-label="Reply">
        <h2 className="text-lg font-semibold">Reply to {ticket.customer_name}</h2>
        <p className="mt-1 text-sm text-muted">The AI is still writing a draft. It will appear here.</p>
      </section>
    );
  }

  const hasExistingReply = !!ticket.agent_reply;
  const charCount = replyText.length;
  const overLimit = charCount > MAX_REPLY_LENGTH;

  return (
    <section aria-label="Reply" className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">
          {canReply ? <label htmlFor="reply-textarea">Reply to {ticket.customer_name}</label> : 'Drafted reply'}
        </h2>
        <p id="reply-help" className="mb-3 mt-1 text-sm text-muted">
          {canReply ? 'Drafted by AI. Check it before you send.' : 'Drafted by AI. Only the assigned agent or an admin can send it.'}
        </p>

        {canReply ? (
          <textarea
            id="reply-textarea"
            aria-describedby="reply-help reply-count"
            aria-invalid={overLimit}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={9}
            className={`block w-full resize-y border bg-white p-4 leading-relaxed ${overLimit ? 'border-danger' : 'border-ink'}`}
          />
        ) : (
          <p className="whitespace-pre-wrap border border-rule bg-paper p-4 leading-relaxed">{draftResponse}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {canReply && (
            <Button
              id="send-reply-btn"
              variant="primary"
              onClick={handleSend}
              disabled={!replyText.trim() || overLimit}
              isBusy={isSending}
            >
              {hasExistingReply ? 'Send updated reply' : 'Send to customer'}
            </Button>
          )}
          <Button id="copy-draft-btn" onClick={handleCopy}>
            {copied ? 'Copied' : 'Copy text'}
          </Button>
          {canReply && (
            <span id="reply-count" className={`ml-auto text-sm ${overLimit ? 'font-semibold text-danger' : 'text-muted'}`}>
              {charCount.toLocaleString()} / {MAX_REPLY_LENGTH.toLocaleString()}
              {overLimit && ', too long'}
            </span>
          )}
        </div>
      </div>

      {hasExistingReply && (
        <div className="border-t border-rule pt-4">
          <h3 className="font-semibold">Last reply sent</h3>
          {ticket.agent_reply_at && <p className="text-sm text-muted">{formatDate(ticket.agent_reply_at)}</p>}
          <p className="mt-3 whitespace-pre-wrap leading-relaxed">{ticket.agent_reply}</p>
        </div>
      )}
    </section>
  );
}
