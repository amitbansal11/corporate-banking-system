async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || `Request failed (${response.status})`);
  }
  return response.json();
}
export const getAccounts = () => request('/accounts');
export const getTransfers = () => request('/transfers');
export const createTransfer = (data) => request('/transfers', { method: 'POST', body: JSON.stringify(data) });
export const decideTransfer = (id, data) => request(`/transfers/${id}/decision`, { method: 'POST', body: JSON.stringify(data) });
