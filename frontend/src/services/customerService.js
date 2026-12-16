import { request } from '../utils/request';

export const customerService = {
  getCustomers: () => request('/customers/', { errorMessage: 'Failed to fetch customers' }),
};
