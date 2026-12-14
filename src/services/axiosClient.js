import axios from 'axios';

export const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5000/api';
export const TOKEN_KEY = 'ai_vtr_jwt_token';

export class ApiClientError extends Error {
  constructor(status, message, { code = null, details = null, retryAfterSeconds = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject(
        new ApiClientError(
          0,
          `Cannot reach backend API at ${API_BASE_URL}. Ensure the Express server is running.`,
          { code: 'BACKEND_UNREACHABLE' }
        )
      );
    }

    const { status, data, headers } = error.response;
    if (status === 401) {
      setAuthToken('');
    }

    const retryAfter =
      data?.details?.retryAfterSeconds ||
      (headers?.['retry-after'] ? Number(headers['retry-after']) : null);

    return Promise.reject(
      new ApiClientError(status, data?.message || `Request failed (${status})`, {
        code: data?.details?.code || data?.code || null,
        details: data?.details || null,
        retryAfterSeconds: retryAfter,
      })
    );
  }
);

export function extractRateLimit(headers = {}) {
  return {
    limit: headers['x-ratelimit-limit'] ?? null,
    remaining: headers['x-ratelimit-remaining'] ?? null,
    reset: headers['x-ratelimit-reset'] ?? null,
    retryAfter: headers['retry-after'] ?? null,
  };
}

export default axiosClient;
