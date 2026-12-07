import api from './client';

export const signup = (data) => api.post('/user/signup', data).then((r) => r.data);

// Login with username OR email + password
export const login = ({ identifier, password }) => {
  const body = identifier.includes('@')
    ? { email: identifier.trim(), password }
    : { username: identifier.trim(), password };
  return api.post('/user/login', body).then((r) => r.data);
};
