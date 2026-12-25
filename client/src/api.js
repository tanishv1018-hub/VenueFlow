const STORAGE_KEY = 'venueflow.session';

export function readSession() {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? null; }
  catch { return null; }
}
export function storeSession(session) {
  if (session) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else sessionStorage.removeItem(STORAGE_KEY);
}

export async function api(path, { method = 'GET', body, signal, authenticated = true } = {}) {
  const session = readSession();
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authenticated && session?.token) headers.Authorization = 'Bearer ' + session.token;
  let response;
  try {
    response = await fetch('/api' + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Unable to reach VenueFlow. Check your connection and try again.');
  }
  let data;
  try { data = await response.json(); }
  catch { throw new Error('The server returned an unexpected response. Please try again.'); }
  if (!response.ok) {
    if (response.status === 401 && authenticated && session?.token) {
      storeSession(null);
      window.dispatchEvent(new Event('venueflow:expired'));
    }
    const error = new Error(data.error?.message || 'Something went wrong.');
    error.code = data.error?.code;
    throw error;
  }
  return data;
}
