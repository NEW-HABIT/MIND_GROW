# 🌱 MindGrow

> **"Build in the physical world; bring it to life in the digital universe."**

MindGrow is a physical-digital AI learning engine for children aged 6–14. Children build real-world structures (clay, blocks, drawings) and the app uses computer vision to scan, analyse, and import them into a digital ecosystem. An AI companion **Echo** watches through the camera, speaks contextually, and drives learning across Physics, Math, Logic, and Creative subjects.

---

## 🏗️ Project Structure

```
MIND_GROW/
├── backend/                    # FastAPI Python backend
│   ├── main.py                 # App entry point
│   ├── config.py               # Settings (env vars)
│   ├── database.py             # Supabase client
│   ├── schemas.py              # Pydantic models
│   ├── requirements.txt
│   ├── routers/
│   │   ├── auth.py             # Sign up / sign in
│   │   ├── scan.py             # Spatial Sync (CNN pipeline)
│   │   ├── echo.py             # Echo AI + WebSocket voice
│   │   ├── parent.py           # Parent Bridge
│   │   └── quests.py           # Quest management
│   └── ml_pipeline/
│       ├── cnn_processor.py    # YOLOv8 + MobileNetV2
│       ├── gemini_vision.py    # Gemini 1.5 Flash Vision
│       └── voice.py            # Whisper STT + ElevenLabs TTS
├── frontend/                   # Flutter app
│   └── lib/
│       ├── main.dart
│       ├── theme/app_theme.dart
│       ├── blocs/              # BLoC state management
│       ├── screens/            # All app screens
│       ├── widgets/            # Reusable components
│       └── services/           # API, Auth, WebSocket
├── supabase/
│   └── schema.sql              # Full DB schema + RLS policies
├── start_backend.bat           # Windows one-click dev startup
└── README.md
```

---

## ⚡ Quick Start

### 1. Supabase Setup
1. Create a free project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor → New Query** and paste + run `supabase/schema.sql`
3. Go to **Storage → New Bucket** → name it `mindgrow-assets`, set to **Public**
4. Copy your **Project URL** and **anon/service keys** from Settings → API

### 2. Backend Setup (Windows)
```bash
# Copy env file and fill in your keys
copy backend\.env.example backend\.env

# Edit backend\.env with your Supabase URL + keys + Gemini API key

# Double-click start_backend.bat  OR run manually:
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --reload
```
Backend runs at: **http://localhost:8000**
Swagger docs: **http://localhost:8000/docs**

### 3. Flutter Setup
```bash
cd frontend

# Add your Supabase credentials as dart-define
flutter run \
  --dart-define=SUPABASE_URL=https://your-project.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=your-anon-key
```

---

## 🔑 Environment Variables (`backend/.env`)

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side) |
| `GEMINI_API_KEY` | Google Gemini API key |
| `ELEVENLABS_API_KEY` | ElevenLabs TTS key (Echo's voice) |
| `ELEVENLABS_VOICE_ID` | Echo's ElevenLabs voice ID |

---

## 👤 User Types

| | **Child** | **Parent** |
|---|---|---|
| Sign up | `role: child` | `role: parent` |
| Dashboard | Digital world, quests, builds | Children overview, activity |
| Camera Scan | ✅ Build scanning | 👁️ View only |
| Echo Voice | ✅ Full voice session | — |
| Daily Prompts | — | ✅ AI-generated dinner topics |
| Link accounts | — | ✅ Link children by email |

---

## 🧠 AI Pipeline

```
Camera Frame
    ↓
YOLOv8 (object detection)
    ↓
MobileNetV2 (trait extraction: colors, complexity, stability)
    ↓
Gemini 1.5 Flash Vision (Echo dialogue + parent prompts)
    ↓
ElevenLabs TTS (Echo's voice output)
    ↑
Whisper STT (child voice input)
```

---

## 📡 Key API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/signup` | Register parent or child |
| POST | `/api/v1/auth/signin` | Sign in |
| POST | `/api/v1/scan/upload` | Upload build image → CNN → Echo reaction |
| GET  | `/api/v1/scan/history/{child_id}` | Child's build gallery |
| POST | `/api/v1/echo/analyze` | Analyse camera frame → Echo dialogue |
| WS   | `/api/v1/echo/session` | Full-duplex voice session |
| GET  | `/api/v1/quests/active/{child_id}` | Active quests |
| POST | `/api/v1/quests/complete` | Submit completed quest |
| GET  | `/api/v1/parent/prompts/{parent_id}` | Today's dinner prompts |
| POST | `/api/v1/parent/prompts/generate/{parent_id}/{child_id}` | Generate AI prompts |

---

## 🛠️ Tech Stack

- **Frontend:** Flutter (Dart) + BLoC + Supabase Flutter SDK
- **Backend:** Python + FastAPI + uvicorn
- **Database:** Supabase (PostgreSQL + Auth + Storage + RLS)
- **Vision AI:** YOLOv8 (Ultralytics) + MobileNetV2 (PyTorch) + Gemini 1.5 Flash
- **Voice:** OpenAI Whisper (STT) + ElevenLabs (TTS)

---

## 📋 Supabase Tables

| Table | Purpose |
|---|---|
| `profiles` | Linked to `auth.users`, stores role + display name |
| `parent_child_links` | Links parent accounts to child accounts |
| `physical_builds` | Scanned builds with vision analysis + Echo reaction |
| `quests` | Seed quest definitions |
| `child_quests` | Which child is on which quest + status |
| `ai_interaction_logs` | Echo conversation history per child |
| `parent_prompts` | Daily AI dinner-table prompts for parents |

---

*MindGrow — Where imagination meets intelligence.*
