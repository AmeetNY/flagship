async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', 'x-actor': 'dashboard-user' },
    ...options,
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

export const api = {
  list: (search = '') => request(`/api/flags?limit=50&search=${encodeURIComponent(search)}`),
  toggle: (key) => request(`/api/flags/${key}/toggle`, { method: 'POST' }),
};
