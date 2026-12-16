/** The first page after signing in. */
export const getHomePath = (user) =>
  user.role === 'admin' || user.role === 'agent' ? '/admin/dashboard' : '/user/dashboard';
