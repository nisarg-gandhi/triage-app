import { request } from '../utils/request';

export const analyticsService = {
  getOverview: () => request('/analytics/overview', { errorMessage: 'Failed to fetch analytics overview' }),
  getCharts: () => request('/analytics/charts', { errorMessage: 'Failed to fetch analytics charts' }),
};
