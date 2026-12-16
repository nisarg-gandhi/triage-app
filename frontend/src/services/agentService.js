import { request } from '../utils/request';

const agentService = {
  /** All agents: { id, name, email, categories, open_ticket_count } */
  getAgents: () => request('/agents/'),
};

export default agentService;
