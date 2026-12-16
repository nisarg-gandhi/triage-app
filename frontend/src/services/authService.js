import { request } from '../utils/request';

export const authService = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  register: (name, email, password) =>
    request('/auth/register', { method: 'POST', body: { name, email, password } }),

  /** Returns { access_token, token_type, user } */
  googleAuth: (accessToken) =>
    request('/auth/google', { method: 'POST', body: { access_token: accessToken } }),

  /** The user the saved token belongs to. A failed request's error has the HTTP status in `status`. */
  getMe: () => request('/auth/me', { errorMessage: 'Failed to fetch user' }),
};
