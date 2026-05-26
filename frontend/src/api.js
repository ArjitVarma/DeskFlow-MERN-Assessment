const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const fetchTickets = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.status) params.append('status', filters.status);
  if (filters.priority) params.append('priority', filters.priority);
  if (filters.breached) params.append('breached', 'true');
  const res = await fetch(`${API}/tickets?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch tickets');
  return res.json();
};

export const fetchStats = async () => {
  const res = await fetch(`${API}/tickets/stats`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
};

export const createTicket = async (data) => {
  const res = await fetch(`${API}/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Failed to create ticket');
  return json;
};

export const updateTicketStatus = async (id, status) => {
  const res = await fetch(`${API}/tickets/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Transition not allowed');
  return json;
};

export const deleteTicket = async (id) => {
  const res = await fetch(`${API}/tickets/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete ticket');
  return res.json();
};
