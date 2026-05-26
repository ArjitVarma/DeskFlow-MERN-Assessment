# 🎯 DeskFlow — MERN Helpdesk Management System

## 🔗 Live Links

| Resource | URL |
|----------|-----|
| 🌐 **Frontend (Netlify)** | https://deskflow-mern-assessment.netlify.app |
| 📦 **Backend (Render)** | https://deskflow-mern-assessment.onrender.com |
| 🐙 **GitHub Repo** | https://github.com/ArjitVarma/DeskFlow-MERN-Assessment |

---

## 📋 Project Overview

DeskFlow is a full-stack helpdesk ticket management system built with the **MERN stack** (MongoDB, Express, React, Node.js). It features a Kanban-style board with drag-and-drop support, SLA tracking, priority management, and real-time status transitions with strict business rules enforcement.

---

## 🏗️ Architecture

```
DeskFlow-MERN-Assessment/
├── backend/                    # Node.js / Express API
│   ├── models/
│   │   └── Ticket.js           # Mongoose schema
│   ├── routes/
│   │   └── tickets.js          # All API endpoints + business logic
│   ├── index.js                # Server entry point
│   ├── package.json
│   ├── .env.example
│   └── DeskFlow_API_Tests.postman_collection.json
└── frontend/                   # React / Vite SPA
    ├── public/
    │   └── _redirects          # Netlify SPA routing
    ├── src/
    │   ├── App.jsx             # Main app + all components
    │   ├── api.js              # API service layer
    │   ├── index.css           # Full design system
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 🚀 Backend — Manual Render Deployment

The backend is designed on Render.
---

## 🌐 Frontend — Netlify Deployment

The frontend is deployed on Netlify.
---

## 📡 API Reference

**Base URL:** https://deskflow-mern-assessment.onrender.com

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check |
| `POST` | `/tickets` | Create a new ticket |
| `GET` | `/tickets` | List tickets (supports filters) |
| `GET` | `/tickets/stats` | Aggregate stats |
| `PATCH` | `/tickets/:id` | Update ticket status |
| `DELETE` | `/tickets/:id` | Delete a ticket |

### Query Filters — `GET /tickets`

| Param | Example | Description |
|-------|---------|-------------|
| `status` | `?status=open` | Filter by status |
| `priority` | `?priority=urgent` | Filter by priority |
| `breached` | `?breached=true` | Only SLA-breached tickets |

### Ticket Schema

```json
{
  "subject": "string (required)",
  "description": "string (required)",
  "customerEmail": "string (required)",
  "priority": "low | medium | high | urgent",
  "status": "open | in_progress | resolved | closed",
  "createdAt": "Date",
  "resolvedAt": "Date | null",
  "ageMinutes": "number (computed)",
  "slaBreached": "boolean (computed)"
}
```

---

## 🔄 Status Transition Rules

| From | Allowed Forward | Allowed Backward |
|------|----------------|-----------------|
| `open` | → `in_progress` | *(none)* |
| `in_progress` | → `resolved` | → `open` |
| `resolved` | → `closed` | → `in_progress` (clears `resolvedAt`) |
| `closed` | *(none)* | → `resolved` |

- **Skipping forward is NOT allowed** (e.g., `open → resolved` → 400)
- **Moving backward is allowed ONE step only**
- Moving to `resolved` sets `resolvedAt`; moving back clears it

---

## ⏱️ SLA Targets

| Priority | Target |
|----------|--------|
| Urgent | 1 hour |
| High | 4 hours |
| Medium | 24 hours |
| Low | 72 hours |

`slaBreached` is `true` if:
- Ticket is **unresolved** and older than the SLA target, OR
- Ticket is **resolved/closed** but `resolvedAt - createdAt > SLA target`

---

## 🧪 Postman Test Suite

Import `backend/DeskFlow_API_Tests.postman_collection.json` into Postman.

Tests cover:
- ✅ Valid ticket creation
- ✅ Missing field validation (400)
- ✅ Valid forward transitions
- ✅ Invalid skip transitions (400)
- ✅ Valid backward transition (one step)
- ✅ Invalid 2-step backward (400)
- ✅ `resolvedAt` set/cleared correctly
- ✅ Derived fields (`ageMinutes`, `slaBreached`) present on all GET responses
- ✅ Stats endpoint structure


## ✨ Features

- 🎯 **Kanban Board** — 4-column drag-and-drop layout
- 🚨 **SLA Breach Alerts** — Pulsing warning on breached tickets
- 📊 **Stats Strip** — Live counts per status/priority/SLA
- 🔍 **Filters** — By priority and SLA breach status
- ✦ **Create Ticket Modal** — Pre-filled with default email
- 🔄 **Smart Transition Buttons** — Only valid moves shown/enabled
- 🗑️ **Delete with confirmation**
- 🍞 **Toast notifications** — Success/error feedback
- 📱 **Responsive** — 4-col → 2-col → 1-col grid

---

*Built with ❤️ using MongoDB · Express · React · Node.js*
