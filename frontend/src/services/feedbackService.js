import { request } from '../utils/request';

/** Agents' feedback on the AI's classification. */
const feedbackService = {
  /**
   * @param {number} ticketId
   * @param {{ is_correct: boolean, correct_category?: string, correct_urgency?: string, feedback_note?: string }} payload
   */
  submitFeedback: (ticketId, payload) =>
    request('/feedback/', { method: 'POST', body: { ticket_id: ticketId, ...payload } }),

  /** Admin only: how often agents agreed with the AI, overall and per category. */
  getAccuracyMetrics: () => request('/feedback/metrics', { errorMessage: 'Failed to fetch accuracy metrics' }),

  /** This agent's feedback for a ticket, or null. */
  getTicketFeedback: (ticketId) =>
    request(`/feedback/ticket/${ticketId}`, { errorMessage: 'Failed to fetch ticket feedback' }),
};

export default feedbackService;
