import { fetchWithAuth } from './fetchWithAuth';
import { parseApiError } from './errorUtils';

/**
 * Call the API and return the response, or throw an Error with a message we can show.
 * Every service uses this, so errors are handled in one place.
 *
 * @param {string} url - Path, for example '/tickets/'
 * @param {Object} [options]
 * @param {string} [options.method]
 * @param {Object} [options.body] - Sent as JSON
 * @param {string} [options.errorMessage] - Shown instead of the backend's own message
 */
export async function requestRaw(url, { method = 'GET', body, errorMessage } = {}) {
  let response;
  try {
    response = await fetchWithAuth(url, { method, body: body && JSON.stringify(body) });
  } catch (cause) {
    // fetch only throws when there was no answer at all
    console.error(`${method} ${url} failed:`, cause);
    throw new Error('Unable to connect to server. Please ensure the backend is running.', { cause });
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const error = new Error(errorMessage || parseApiError(errorData));
    error.status = response.status;
    console.error(`${method} ${url} failed:`, error);
    throw error;
  }
  return response;
}

/** Same as requestRaw, but returns the JSON body. */
export async function request(url, options) {
  const response = await requestRaw(url, options);
  return response.json();
}
