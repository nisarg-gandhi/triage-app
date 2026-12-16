import { request, requestRaw } from '../utils/request';

/** Turns { status: 'open', search: '' } into '?status=open'. Empty filters are left out. */
function toQuery({ search, status, category, urgency }) {
  const used = Object.entries({ search, status, category, urgency }).filter(([, value]) => value);
  return used.length ? `?${new URLSearchParams(used)}` : '';
}

const ticketService = {
  /** @param {{ subject: string, message: string }} ticket */
  createTicket: (ticket) => request('/tickets/', { method: 'POST', body: ticket }),

  /** For visitors without an account. @param {{ name, email, subject, message }} ticket */
  submitPublicTicket: (ticket) => request('/tickets/public', { method: 'POST', body: ticket }),

  getTicket: (id) => request(`/tickets/${id}`, { errorMessage: 'Failed to fetch ticket' }),

  /** @param {{ search?, status?, category?, urgency? }} filters */
  getTickets: (filters = {}) =>
    request(`/tickets/${toQuery(filters)}`, { errorMessage: 'Failed to fetch tickets' }),

  getNeedsReviewTickets: () =>
    request('/tickets/needs-review', { errorMessage: 'Failed to fetch tickets needing review' }),

  /** Open and in-progress tickets assigned to the logged-in agent. */
  getMyQueue: () => request('/tickets/my-queue', { errorMessage: 'Failed to fetch queue' }),

  /** The filtered tickets as a CSV blob. */
  async exportTickets(filters = {}) {
    const response = await requestRaw(`/tickets/export${toQuery(filters)}`, { errorMessage: 'Failed to export tickets' });
    return response.blob();
  },

  updateTicketStatus: (id, status) =>
    request(`/tickets/${id}/status`, {
      method: 'PATCH',
      body: { status },
      errorMessage: 'Failed to update ticket status',
    }),

  /** Admin only. @param {'ai_suggested'|'manual'|'reassigned'} reason */
  assignAgent: (id, agentId, reason) =>
    request(`/tickets/${id}/assign`, { method: 'PATCH', body: { agent_id: agentId, reason } }),

  /** Send or replace the reply the customer sees. */
  sendTicketReply: (id, reply) =>
    request(`/tickets/${id}/reply`, { method: 'PATCH', body: { reply } }),
};

export default ticketService;
