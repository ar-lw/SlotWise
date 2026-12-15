import axios from 'axios';

export const TOKEN_KEY = 'slotwise.token';

/**
 * One Axios instance for the whole app. The request interceptor attaches the
 * JWT, so no page has to think about headers.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * Turn an Axios error into a predictable object the UI can render:
 * { message, errors: [{ field, message }], status }
 */
export function toApiError(error) {
  if (error.response) {
    const { data, status } = error.response;
    return {
      status,
      message: data?.message || 'Something went wrong. Please try again.',
      errors: Array.isArray(data?.errors) ? data.errors : [],
    };
  }
  if (error.code === 'ECONNABORTED') {
    return { status: 0, message: 'The request took too long. Please try again.', errors: [] };
  }
  return {
    status: 0,
    message: 'Cannot reach the SlotWise server. Is the API running?',
    errors: [],
  };
}

/** Map field errors from the API onto a { field: message } object. */
export function fieldErrorsFrom(apiError) {
  return (apiError?.errors || []).reduce((accumulator, item) => {
    if (item?.field) accumulator[item.field] = item.message;
    return accumulator;
  }, {});
}

export default api;
