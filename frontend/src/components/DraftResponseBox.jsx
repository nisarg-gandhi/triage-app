import { Copy, CheckCircle, Sparkles, Send, Clock, RefreshCcw } from 'lucide-react';
import { useState, useEffect } from 'react';
import ticketService from '../services/ticketService';
import { formatDate } from '../utils/formatDate';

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

  // Keep textarea in sync if the parent ticket changes (e.g. SSE update)
  useEffect(() => {
    setReplyText(draftResponse || '');
  }, [draftResponse]);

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
      window.dispatchEvent(new CustomEvent('toast:show', {
        detail: { message: 'Reply sent to customer', type: 'success' },
      }));
      onReplySent?.(updated);
    } catch (err) {
      window.dispatchEvent(new CustomEvent('toast:show', {
        detail: { message: err.message || 'Failed to send reply', type: 'error' },
      }));
    } finally {
      setIsSending(false);
    }
  };

  if (!draftResponse) return null;

  const hasExistingReply = !!ticket?.agent_reply;
  const charCount = replyText.length;
  const overLimit = charCount > 5000;

  return (
    <div className="bg-indigo-50/50 rounded-xl border border-indigo-100/50 p-6 shadow-sm space-y-4">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 text-indigo-700 font-semibold">
          <Sparkles className="w-5 h-5" />
          <span>AI Draft Response</span>
        </div>
        <button
          id="copy-draft-btn"
          onClick={handleCopy}
          className="flex items-center space-x-1.5 px-3 py-1.5 text-sm font-medium text-indigo-600 bg-white border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
        >
          {copied ? (
            <>
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copy Response</span>
            </>
          )}
        </button>
      </div>

      {/* Editable reply textarea (only when agent/admin can reply) */}
      {canReply ? (
        <div className="space-y-2">
          <textarea
            id="reply-textarea"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={8}
            placeholder="Edit the AI draft or write your own reply…"
            className={`w-full px-4 py-3 rounded-xl border shadow-sm text-slate-700 text-sm leading-relaxed resize-y focus:outline-none focus:ring-2 transition-all ${
              overLimit
                ? 'border-rose-300 focus:ring-rose-500/30 bg-rose-50/30'
                : 'border-indigo-100 focus:ring-indigo-500/30 bg-white'
            }`}
          />
          {/* Char count + Send button row */}
          <div className="flex items-center justify-between gap-3">
            <span className={`text-xs font-medium ${overLimit ? 'text-rose-500' : 'text-slate-400'}`}>
              {charCount.toLocaleString()} / 5,000
            </span>
            <button
              id="send-reply-btn"
              onClick={handleSend}
              disabled={!replyText.trim() || overLimit || isSending}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-xl shadow-sm shadow-indigo-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
            >
              {isSending ? (
                <RefreshCcw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {hasExistingReply ? 'Send Updated Reply' : 'Send to Customer'}
            </button>
          </div>
        </div>
      ) : (
        /* Read-only view for admins or non-assigned agents */
        <div className="bg-white rounded-xl p-5 border border-indigo-100/50 shadow-sm text-slate-700 whitespace-pre-wrap leading-relaxed text-sm">
          {draftResponse}
        </div>
      )}

      {/* Last-sent reply confirmation */}
      {hasExistingReply && (
        <div className="mt-1 pt-4 border-t border-indigo-100/60 space-y-2">
          <p className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">
            Last Reply Sent
          </p>
          <div className="bg-white rounded-xl p-4 border border-indigo-100/50 shadow-sm text-slate-700 whitespace-pre-wrap leading-relaxed text-sm">
            {ticket.agent_reply}
          </div>
          {ticket.agent_reply_at && (
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              Sent on {formatDate(ticket.agent_reply_at)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
