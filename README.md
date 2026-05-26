# 🎯 DeskFlow — MERN Helpdesk Management System

> **Assessment Submission**
> 
> | Field | Value |
> |-------|-------|
> | **College Email ID** | arjitvarma231025@acropolis.in |
> | **College Roll Number** | 0827IT231032 |
> | **User ID** | arjit_varma_30112005 |

---

## 🔗 Live Links

| Resource | URL |
|----------|-----|
| 🌐 **Frontend (Netlify)** | https://deskflow-mern-assessment.netlify.app |
| 📦 **Backend (Render)** | *(Configure manually — see instructions below)* |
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

The backend is designed for deployment on [Render.com](https://render.com) as a **Web Service**.

### Step-by-Step Render Deployment

1. Go to [render.com](https://render.com) → **New** → **Web Service**
2. Connect your GitHub repo: `ArjitVarma/DeskFlow-MERN-Assessment`
3. Set the following:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** `Node`

4. Add **Environment Variables** in the Render dashboard:

   | Key | Value |
   |-----|-------|
   | `MONGO_URI` | `mongodb+srv://<user>:<pass>@cluster.mongodb.net/deskflow?retryWrites=true&w=majority` |
   | `PORT` | `10000` *(Render sets this automatically, but you can also leave it)* |

5. Click **Deploy** — Render will install deps and start with `node index.js`

> ⚠️ **IMPORTANT:** Never commit a real `.env` file. Use only `.env.example` as a template.

---

## 🌐 Frontend — Netlify Deployment

The frontend is deployed on Netlify. To redeploy or configure:

1. Go to [app.netlify.com](https://app.netlify.com)
2. **Base directory:** `frontend`
3. **Build command:** `npm run build`
4. **Publish directory:** `frontend/dist`
5. Add **Environment Variable:**
   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | `https://your-render-backend-url.onrender.com` |

The `frontend/public/_redirects` file ensures SPA routing works:
```
/* /index.html 200
```

---

## 📡 API Reference

**Base URL:** `http://localhost:5000` (local) or your Render URL (production)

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

---

## 🛠️ Local Development

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your MONGO_URI
npm install
npm run dev   # nodemon
# or
npm start     # node index.js
```

### Frontend
```bash
cd frontend
cp .env.example .env
# Edit VITE_API_URL=http://localhost:5000
npm install
npm run dev   # Vite dev server on port 3000
```

---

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
