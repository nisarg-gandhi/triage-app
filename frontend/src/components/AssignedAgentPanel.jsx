import { useState, useEffect } from 'react';
import ticketService from '../services/ticketService';
import agentService from '../services/agentService';
import AssignmentReasonBadge from './AssignmentReasonBadge';
import Button from './Button';
import { showToast } from '../utils/toast';

/** Admins assign a ticket here, or accept the suggested agent. */
export default function AssignedAgentPanel({ ticket, onAssigned }) {
  const [agents, setAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [loadingAgents, setLoadingAgents] = useState(true);

  // Load agents list once
  useEffect(() => {
    agentService.getAgents()
      .then(setAgents)
      .catch(console.error)
      .finally(() => setLoadingAgents(false));
  }, []);

  // Filter agents to those who handle this ticket's category (client-side)
  const matchingAgents = ticket.category
    ? agents.filter((a) => a.categories?.includes(ticket.category))
    : agents;

  // Fall back to all agents if none match the category
  const dropdownAgents = matchingAgents.length > 0 ? matchingAgents : agents;

  const suggestedAgent = ticket.ai_suggested_agent_id
    ? agents.find((a) => a.id === ticket.ai_suggested_agent_id)
    : null;

  const handleAcceptSuggestion = async () => {
    if (!suggestedAgent) return;
    setIsAssigning(true);
    try {
      const updated = await ticketService.assignAgent(ticket.id, suggestedAgent.id, 'ai_suggested');
      onAssigned(updated);
    } catch (err) {
      showToast(`Assignment failed: ${err.message}`, 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleManualAssign = async () => {
    if (!selectedAgentId) return;
    setIsAssigning(true);
    const reason = ticket.assigned_agent_id ? 'reassigned' : 'manual';
    try {
      const updated = await ticketService.assignAgent(ticket.id, Number(selectedAgentId), reason);
      onAssigned(updated);
      setSelectedAgentId('');
    } catch (err) {
      showToast(`Assignment failed: ${err.message}`, 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <section aria-label="Assigned agent" className="space-y-4 border-t border-ink pt-4">
      <div>
        <h2 className="text-lg font-semibold">Assigned agent</h2>
        {ticket.assigned_agent ? (
          <p className="mt-1 text-sm">
            <span className="block font-semibold">{ticket.assigned_agent.name}</span>
            <span className="block truncate text-muted">{ticket.assigned_agent.email}</span>
            {ticket.assignment_reason && (
              <span className="mt-2 block">
                <AssignmentReasonBadge reason={ticket.assignment_reason} />
              </span>
            )}
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted">Nobody yet.</p>
        )}
      </div>

      {suggestedAgent && !ticket.assigned_agent_id && (
        <div className="space-y-2">
          <p className="text-sm">
            Suggested: <span className="font-semibold">{suggestedAgent.name}</span>, {suggestedAgent.open_ticket_count} open
          </p>
          <Button id="accept-ai-suggestion-btn" onClick={handleAcceptSuggestion} isBusy={isAssigning} className="w-full">
            Assign to {suggestedAgent.name}
          </Button>
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="agent-assignment-select" className="block text-sm font-medium">
          {ticket.assigned_agent_id ? 'Change agent' : 'Or choose an agent'}
        </label>
        <select
          id="agent-assignment-select"
          value={selectedAgentId}
          onChange={(e) => setSelectedAgentId(e.target.value)}
          disabled={loadingAgents}
          className="min-h-11 w-full border border-ink bg-white px-3 text-sm"
        >
          <option value="">{loadingAgents ? 'Loading agents…' : 'Select agent'}</option>
          {dropdownAgents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name} ({agent.open_ticket_count} open)
            </option>
          ))}
        </select>
        <Button id="assign-agent-btn" onClick={handleManualAssign} disabled={!selectedAgentId} isBusy={isAssigning} className="w-full">
          {ticket.assigned_agent_id ? 'Reassign' : 'Assign'}
        </Button>
      </div>
    </section>
  );
}
