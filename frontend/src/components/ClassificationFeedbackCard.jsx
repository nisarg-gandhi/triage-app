import { useState, useEffect } from 'react';
import feedbackService from '../services/feedbackService';
import Button from './Button';
import { showToast } from '../utils/toast';
import { CATEGORIES, URGENCIES } from '../utils/ticketOptions';

/** The assigned agent says whether the AI classified the ticket correctly. */
export default function ClassificationFeedbackCard({ ticketId }) {
  const [hasFeedback, setHasFeedback] = useState(null); // null = loading
  const [isCorrect, setIsCorrect] = useState(null);     // true | false | null
  const [correctCategory, setCorrectCategory] = useState('');
  const [correctUrgency, setCorrectUrgency] = useState('');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Check on mount whether feedback was already submitted
  useEffect(() => {
    feedbackService.getTicketFeedback(ticketId)
      .then((data) => setHasFeedback(!!data))
      .catch(() => setHasFeedback(false)); // silently fall back to showing the form
  }, [ticketId]);

  const handleSubmit = async () => {
    if (isCorrect === null) return;
    setIsSubmitting(true);
    try {
      await feedbackService.submitFeedback(ticketId, {
        is_correct: isCorrect,
        correct_category: isCorrect ? null : (correctCategory || null),
        correct_urgency: isCorrect ? null : (correctUrgency || null),
        feedback_note: feedbackNote || null,
      });
      setSubmitted(true);
      setHasFeedback(true);
    } catch (err) {
      showToast(`Feedback error: ${err.message}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (hasFeedback === null) return null; // still checking

  if (hasFeedback || submitted) {
    return (
      <p role="status" className="border-t border-ink pt-4 text-sm">
        <span className="font-semibold">Thanks for your feedback.</span> It counts towards the AI accuracy score.
      </p>
    );
  }

  return (
    <section aria-label="Feedback on the AI" className="space-y-3 border-t border-ink pt-4">
      <h2 className="text-lg font-semibold">Did the AI get it right?</h2>

      <div className="flex gap-2">
        <Button
          id="feedback-correct-btn"
          aria-pressed={isCorrect === true}
          onClick={() => setIsCorrect(true)}
          className="flex-1 aria-pressed:bg-ink aria-pressed:text-white"
        >
          Yes
        </Button>
        <Button
          id="feedback-incorrect-btn"
          aria-pressed={isCorrect === false}
          onClick={() => setIsCorrect(false)}
          className="flex-1 aria-pressed:bg-ink aria-pressed:text-white"
        >
          No
        </Button>
      </div>

      {isCorrect === false && (
        <div className="space-y-3">
          <p className="text-sm text-muted">What should it have been? All optional.</p>
          <select
            id="feedback-category-select"
            aria-label="Correct category"
            value={correctCategory}
            onChange={(e) => setCorrectCategory(e.target.value)}
            className="min-h-11 w-full border border-ink bg-white px-3 text-sm"
          >
            <option value="">Correct category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            id="feedback-urgency-select"
            aria-label="Correct urgency"
            value={correctUrgency}
            onChange={(e) => setCorrectUrgency(e.target.value)}
            className="min-h-11 w-full border border-ink bg-white px-3 text-sm"
          >
            <option value="">Correct urgency</option>
            {URGENCIES.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
          <textarea
            id="feedback-note-textarea"
            aria-label="Note"
            value={feedbackNote}
            onChange={(e) => setFeedbackNote(e.target.value)}
            placeholder="Note"
            rows={2}
            className="block w-full resize-y border border-ink bg-white p-3 text-sm placeholder:text-muted"
          />
        </div>
      )}

      <Button id="feedback-submit-btn" onClick={handleSubmit} disabled={isCorrect === null} isBusy={isSubmitting} className="w-full">
        Send feedback
      </Button>
    </section>
  );
}
