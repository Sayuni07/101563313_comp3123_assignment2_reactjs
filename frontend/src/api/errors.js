// Converts any Axios error into a short, user-friendly message.
// Never shows stack traces or raw error objects.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (!error.response) return 'Cannot reach the server. Check your connection or try again in a moment.';

  const { status, data } = error.response;
  const serverMsg = typeof data?.message === 'string' ? data.message : '';

  switch (status) {
    case 400:
      return serverMsg && serverMsg !== 'Validation failed' ? serverMsg : 'Please check the highlighted fields.';
    case 401:
      return serverMsg === 'Invalid credentials'
        ? 'Invalid username/email or password.'
        : 'Your session has expired. Please log in again.';
    case 403:
      return 'You do not have permission to access this employee.';
    case 404:
      return 'Employee not found.';
    case 409:
      return serverMsg || 'This record already exists.';
    case 413:
      return 'The file or request is too large.';
    case 429:
      return 'Too many requests. Please wait a few minutes and try again.';
    default:
      return status >= 500 ? 'The server had a problem. Please try again later.' : serverMsg || fallback;
  }
}

// Field-level validation errors returned by express-validator: { field: message }
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, e) => {
    if (e.field && !acc[e.field]) acc[e.field] = e.message;
    return acc;
  }, {});
}
