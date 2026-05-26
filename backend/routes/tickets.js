const express = require('express');
const router = express.Router();
const Ticket = require('../models/Ticket');

// ─── Status transition rules ───────────────────────────────────────────────
const STATUS_ORDER = ['open', 'in_progress', 'resolved', 'closed'];

// SLA targets in hours per priority
const SLA_HOURS = { urgent: 1, high: 4, medium: 24, low: 72 };

function getStatusIndex(s) {
  return STATUS_ORDER.indexOf(s);
}

function isValidTransition(from, to) {
  const fromIdx = getStatusIndex(from);
  const toIdx = getStatusIndex(to);
  // Forward: only one step at a time
  if (toIdx > fromIdx) return toIdx - fromIdx === 1;
  // Backward: only one step
  if (toIdx < fromIdx) return fromIdx - toIdx === 1;
  // Same status
  return false;
}

// ─── Derived fields helper ─────────────────────────────────────────────────
function computeDerived(ticket) {
  const now = new Date();
  const isResolved = ticket.status === 'resolved' || ticket.status === 'closed';
  const endTime = isResolved && ticket.resolvedAt ? ticket.resolvedAt : now;
  const ageMinutes = Math.floor((endTime - ticket.createdAt) / 60000);

  const slaHours = SLA_HOURS[ticket.priority] || 24;
  const slaMs = slaHours * 3600000;
  let slaBreached = false;

  if (isResolved && ticket.resolvedAt) {
    slaBreached = ticket.resolvedAt - ticket.createdAt > slaMs;
  } else {
    slaBreached = now - ticket.createdAt > slaMs;
  }

  return { ageMinutes, slaBreached };
}

function formatTicket(t) {
  const obj = t.toObject();
  const { ageMinutes, slaBreached } = computeDerived(t);
  return { ...obj, ageMinutes, slaBreached };
}

// ─── POST /tickets ─────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { subject, description, customerEmail, priority } = req.body;
    if (!subject || !description || !customerEmail) {
      return res.status(400).json({ error: 'subject, description, and customerEmail are required.' });
    }
    const ticket = await Ticket.create({ subject, description, customerEmail, priority });
    res.status(201).json(formatTicket(ticket));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /tickets/stats ────────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const tickets = await Ticket.find();
    const stats = {
      byStatus: { open: 0, in_progress: 0, resolved: 0, closed: 0 },
      byPriority: { low: 0, medium: 0, high: 0, urgent: 0 },
      totalSlaBreached: 0,
    };
    for (const t of tickets) {
      stats.byStatus[t.status] = (stats.byStatus[t.status] || 0) + 1;
      stats.byPriority[t.priority] = (stats.byPriority[t.priority] || 0) + 1;
      const { slaBreached } = computeDerived(t);
      if (slaBreached) stats.totalSlaBreached++;
    }
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /tickets ──────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;

    let tickets = await Ticket.find(filter).sort({ createdAt: -1 });

    // Optionally filter by SLA breach
    if (req.query.breached === 'true') {
      tickets = tickets.filter((t) => computeDerived(t).slaBreached);
    }

    res.json(tickets.map(formatTicket));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /tickets/:id ────────────────────────────────────────────────────
router.patch('/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'status is required in body.' });

    if (!STATUS_ORDER.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${STATUS_ORDER.join(', ')}` });
    }

    if (!isValidTransition(ticket.status, status)) {
      return res.status(400).json({
        error: `Invalid transition: ${ticket.status} → ${status}. Only one step forward or one step backward is allowed.`,
      });
    }

    // Handle resolvedAt
    if (status === 'resolved') {
      ticket.resolvedAt = new Date();
    } else if (ticket.status === 'resolved' && getStatusIndex(status) < getStatusIndex('resolved')) {
      ticket.resolvedAt = null;
    }

    ticket.status = status;
    await ticket.save();
    res.json(formatTicket(ticket));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /tickets/:id ───────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findByIdAndDelete(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ message: 'Ticket deleted successfully.', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
