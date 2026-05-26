import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchTickets, fetchStats, createTicket, updateTicketStatus, deleteTicket } from './api';

// ─── Constants ──────────────────────────────────────────────────────────────
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const STATUS_LABELS = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', closed: 'Closed' };
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const STATUS_ORDER = { open: 0, in_progress: 1, resolved: 2, closed: 3 };

function canTransition(from, to) {
  const f = STATUS_ORDER[from];
  const t = STATUS_ORDER[to];
  if (t > f) return t - f === 1;
  if (t < f) return f - t === 1;
  return false;
}

function fmtAge(minutes) {
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  return `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h`;
}

// ─── Toast ────────────────────────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((msg, type = 'success') => {
    const id = Date.now();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3500);
  }, []);
  return { toasts, push };
}

// ─── Create Ticket Modal ───────────────────────────────────────────────────
function CreateModal({ onClose, onCreate }) {
  const [form, setForm] = useState({
    subject: '',
    description: '',
    customerEmail: 'arjitvarma231025@acropolis.in',
    priority: 'medium',
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handle = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setErr('');
    try {
      const t = await createTicket(form);
      onCreate(t);
      onClose();
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>✦ Create New Ticket</h2>
        {err && <div className="toast error" style={{ marginBottom: '1rem', pointerEvents: 'all' }}>{err}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Subject *</label>
            <input required value={form.subject} onChange={e => handle('subject', e.target.value)} placeholder="Brief issue summary" />
          </div>
          <div className="form-group">
            <label>Description *</label>
            <textarea required value={form.description} onChange={e => handle('description', e.target.value)} placeholder="Detailed description of the issue..." />
          </div>
          <div className="form-group">
            <label>Customer Email *</label>
            <input required type="email" value={form.customerEmail} onChange={e => handle('customerEmail', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Priority</label>
            <select value={form.priority} onChange={e => handle('priority', e.target.value)}>
              {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating...' : '✦ Create Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Ticket Card ───────────────────────────────────────────────────────────
function TicketCard({ ticket, onStatusChange, onDelete, dragging }) {
  const nextStatus = STATUSES[STATUS_ORDER[ticket.status] + 1];
  const prevStatus = STATUSES[STATUS_ORDER[ticket.status] - 1];
  const [moving, setMoving] = useState(false);

  const move = async (status) => {
    setMoving(true);
    try { await onStatusChange(ticket._id, status); } finally { setMoving(false); }
  };

  const nextLabel = nextStatus ? `→ ${STATUS_LABELS[nextStatus]}` : null;
  const prevLabel = prevStatus ? `← ${STATUS_LABELS[prevStatus]}` : null;

  return (
    <div
      className={`ticket-card priority-${ticket.priority} ${dragging ? 'dragging' : ''}`}
      draggable
      onDragStart={e => e.dataTransfer.setData('ticketId', ticket._id)}
    >
      {ticket.slaBreached && (
        <div className="sla-breached-banner">⚠ SLA Breached</div>
      )}
      <div className="ticket-subject">{ticket.subject}</div>
      <div className="ticket-email">{ticket.customerEmail}</div>
      <div className="ticket-meta">
        <span className={`priority-badge badge-${ticket.priority}`}>{ticket.priority}</span>
        <span className="ticket-age">⏱ {fmtAge(ticket.ageMinutes)}</span>
      </div>
      <div className="ticket-actions">
        {prevLabel && (
          <button
            className="btn btn-sm btn-cancel"
            disabled={moving}
            onClick={() => move(prevStatus)}
            title={`Move to ${STATUS_LABELS[prevStatus]}`}
          >{prevLabel}</button>
        )}
        {nextLabel && (
          <button
            className="btn btn-sm btn-primary"
            disabled={moving}
            onClick={() => move(nextStatus)}
            title={`Move to ${STATUS_LABELS[nextStatus]}`}
          >{nextLabel}</button>
        )}
        <button
          className="btn btn-sm btn-danger"
          disabled={moving}
          onClick={() => onDelete(ticket._id)}
          title="Delete"
        >🗑</button>
      </div>
    </div>
  );
}

// ─── Board Column ──────────────────────────────────────────────────────────
function Column({ status, tickets, onStatusChange, onDelete, onDrop }) {
  const [dragOver, setDragOver] = useState(false);
  const [draggingId, setDraggingId] = useState(null);

  const handleDragOver = e => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = () => setDragOver(false);
  const handleDrop = e => {
    e.preventDefault();
    setDragOver(false);
    const ticketId = e.dataTransfer.getData('ticketId');
    if (ticketId) onDrop(ticketId, status);
  };

  return (
    <div
      className={`column col-${status} ${dragOver ? 'drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="column-header">
        <div className="column-dot" />
        <span className="column-title">{STATUS_LABELS[status]}</span>
        <span className="column-count">{tickets.length}</span>
      </div>
      <div className="column-body">
        {tickets.length === 0 ? (
          <div className="empty-col">
            <div className="empty-icon">📭</div>
            <span>No tickets</span>
          </div>
        ) : (
          tickets.map(t => (
            <TicketCard
              key={t._id}
              ticket={t}
              onStatusChange={onStatusChange}
              onDelete={onDelete}
              dragging={draggingId === t._id}
            />
          ))
        )}
      </div>
    </div>
  );
}

// ─── Stats Strip ───────────────────────────────────────────────────────────
function StatsStrip({ stats }) {
  if (!stats) return null;
  const { byStatus, byPriority, totalSlaBreached } = stats;
  return (
    <div className="stats-strip">
      <div className="stat-card">
        <span className="stat-label">Open</span>
        <span className="stat-value open-color">{byStatus.open || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">In Progress</span>
        <span className="stat-value progress-color">{byStatus.in_progress || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Resolved</span>
        <span className="stat-value resolved-color">{byStatus.resolved || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Closed</span>
        <span className="stat-value closed-color">{byStatus.closed || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">🚨 SLA Breached</span>
        <span className="stat-value sla-color">{totalSlaBreached || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Urgent</span>
        <span className="stat-value" style={{ color: 'var(--urgent)' }}>{byPriority.urgent || 0}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">High</span>
        <span className="stat-value" style={{ color: 'var(--high)' }}>{byPriority.high || 0}</span>
      </div>
    </div>
  );
}

// ─── App ───────────────────────────────────────────────────────────────────
export default function App() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filterPriority, setFilterPriority] = useState('');
  const [filterBreached, setFilterBreached] = useState(false);
  const { toasts, push } = useToast();

  const load = useCallback(async () => {
    try {
      const filters = {};
      if (filterPriority) filters.priority = filterPriority;
      if (filterBreached) filters.breached = true;
      const [ts, st] = await Promise.all([fetchTickets(filters), fetchStats()]);
      setTickets(ts);
      setStats(st);
    } catch (e) {
      push('Failed to load tickets. Is the backend running?', 'error');
    } finally {
      setLoading(false);
    }
  }, [filterPriority, filterBreached]);

  useEffect(() => { load(); }, [load]);

  const handleStatusChange = async (id, status) => {
    try {
      const updated = await updateTicketStatus(id, status);
      setTickets(p => p.map(t => t._id === id ? updated : t));
      const [st] = await Promise.all([fetchStats()]);
      setStats(st);
      push(`Ticket moved to ${STATUS_LABELS[status]}`, 'success');
    } catch (e) {
      push(e.message, 'error');
    }
  };

  const handleDrop = async (ticketId, newStatus) => {
    const ticket = tickets.find(t => t._id === ticketId);
    if (!ticket || ticket.status === newStatus) return;
    if (!canTransition(ticket.status, newStatus)) {
      push(`Invalid transition: ${STATUS_LABELS[ticket.status]} → ${STATUS_LABELS[newStatus]}`, 'error');
      return;
    }
    await handleStatusChange(ticketId, newStatus);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this ticket?')) return;
    try {
      await deleteTicket(id);
      setTickets(p => p.filter(t => t._id !== id));
      const st = await fetchStats();
      setStats(st);
      push('Ticket deleted', 'success');
    } catch (e) {
      push(e.message, 'error');
    }
  };

  const handleCreate = (ticket) => {
    setTickets(p => [ticket, ...p]);
    fetchStats().then(setStats).catch(() => {});
    push('Ticket created successfully!', 'success');
  };

  const ticketsByStatus = (status) => tickets.filter(t => t.status === status);

  return (
    <>
      {/* Header */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">🎯</div>
          <div>
            <h1>Desk<span>Flow</span></h1>
            <div className="header-subtitle">Helpdesk Ticket Management</div>
          </div>
        </div>
        <button id="create-ticket-btn" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          ✦ New Ticket
        </button>
      </header>

      {/* Stats */}
      <StatsStrip stats={stats} />

      {/* Controls */}
      <div className="controls-bar">
        <div className="filter-group">
          <span className="filter-label">Priority:</span>
          <select
            id="filter-priority"
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
          >
            <option value="">All</option>
            {PRIORITIES.map(p => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
        </div>
        <div
          id="filter-breached"
          className={`sla-toggle ${filterBreached ? 'active' : ''}`}
          onClick={() => setFilterBreached(p => !p)}
        >
          ⚠ SLA Breached {filterBreached ? '✓' : ''}
        </div>
        <button
          id="refresh-btn"
          className="btn btn-cancel"
          onClick={load}
          style={{ marginLeft: 'auto' }}
        >↻ Refresh</button>
      </div>

      {/* Board */}
      {loading ? (
        <div className="loading-spinner">
          <div className="spinner" />
          Loading tickets...
        </div>
      ) : (
        <div className="board">
          {STATUSES.map(status => (
            <Column
              key={status}
              status={status}
              tickets={ticketsByStatus(status)}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
              onDrop={handleDrop}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <CreateModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />
      )}

      {/* Toasts */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>{t.msg}</div>
        ))}
      </div>
    </>
  );
}
