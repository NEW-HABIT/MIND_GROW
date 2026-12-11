# MindGrow — Learn. Play. Discover. Grow.

Gamified, adaptive learning platform for children aged 5–12 with verifiable parental consent, least-privilege child sessions, server-enforced parental controls, an interactive Alphabet Tracing (A–Z) game, free keyless educational YouTube videos, and `scikit-learn` Cosine Similarity recommendations.

## Repository Layout

- [docs/mindgrow_system_architecture.png](./docs/mindgrow_system_architecture.png) — System Architecture Diagram
- [docs/ARCHITECTURE_AND_ERD.md](./docs/ARCHITECTURE_AND_ERD.md) — Database ERD, RBAC Permission Matrix & API Contract
- [PROJECT_PLAN.md](./PROJECT_PLAN.md) — Master Project Plan & Roadmap
- `backend/` — Python + Django REST Framework + SimpleJWT + `scikit-learn`
- `frontend/` — Next.js 15 + React 19 + TypeScript + Tailwind CSS + Framer Motion
- `start-dev.ps1` — Native Windows PowerShell launcher (no Docker required)

## Quick Start (Clone & Run)

### 1. Backend (Django REST Framework)
```powershell
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_mindgrow
python manage.py test
python manage.py runserver 127.0.0.1:8000
```
API docs: `http://127.0.0.1:8000/api/docs/`

### 2. Frontend (Next.js)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

### Demo Accounts (Created by `seed_mindgrow`)
- **Demo Parent:** `parent@mindgrow.app` / `MindGrowParent!2026` (Parent PIN: `1234`)
- **Demo Admin CMS:** `admin@mindgrow.app` / `MindGrowAdmin!2026`
