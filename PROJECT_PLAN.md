# MindGrow — Master Project Plan (MVP & Product Roadmap)

**Based on:** MindGrow Project Requirements Document (PRD) v1.0 (08 December 2026) & 8 Uploaded UI Reference Concepts  
**Target Platform (MVP):** Responsive Web Application (Desktop, Tablet, Mobile Browsers)  
**Target Audience:** Children aged 5–12 (configurable age bands), Parents/Guardians, Administrators/Content Managers *(Educators in later phase)*  
**Core Stack:** Next.js + TypeScript + Tailwind CSS + Framer Motion + Phaser.js | Python + Django REST Framework + PostgreSQL *(+ Redis/Celery, Object Storage/CDN, AI/RAG phased as needed)*

---

## 1. Executive Summary & Product Strategy

MindGrow is a gamified, adaptive digital learning platform designed to convert passive screen time into active, measurable learning through structured curricula, interactive mini-games, non-manipulative gamification, and transparent parental controls.

Per the PRD baseline, **product success is measured by learning mastery, retention, healthy engagement, accessibility, safety, and parent trust**—never by raw time spent on the platform.

### Strategic Delivery Approach
1. **Web-First Responsive MVP (12 Weeks / 6 Phases):** Deliver all `Must` requirements (`FR-001`–`FR-008`, `FR-011`–`FR-014`, `FR-020`) and high-value `Should` experiences (`FR-009` Missions, `FR-010` Avatar/Inventory, `FR-017` Accessibility) with strict child-safety and server-enforced parental controls.
2. **Modular Architecture:** Start with Next.js + DRF + PostgreSQL + Object Storage, introducing Redis/Celery for background jobs/reporting and Python AI/RAG services (**Milo**) cleanly in later phases without over-engineering Day 1.
3. **UI Convergence:** Unify the 8 uploaded UI reference concepts into **two cohesive, responsive design modes**:
   - **Child Mode (Exploratory, Low-Clutter, Age-Adaptive):** Large touch targets, warm/playful 3D-style cards, spatial learning worlds, restrained Framer Motion, and reduced-motion support.
   - **Parent & Admin Mode (Calm, High-Clarity, Data-Focused):** Clean typography, readable progress charts, schedule/limit controls, and audit transparency.

---

## 2. UI Reference Analysis & Screen-to-PRD Mapping

The 8 uploaded UI concepts provide strong visual building blocks across mobile and tablet form factors, but require harmonization and **strict PRD safety filtering** before implementation:

| Ref # | Concept Shown | PRD Alignment & Adoption | Required Modifications for MindGrow |
| :--- | :--- | :--- | :--- |
| **1** | **Mobile Child Home, Math Track & Rewards** | **Core Mobile/Compact Child Shell.** Matches `FR-004`, `FR-005`, `FR-008`, `FR-009`, `FR-011`. Clean 5-tab nav (`Home`, `Learn`, `Games`, `Rewards`, `Profile`), Daily Goal banner, Continue Learning, Recommended for You, Coins (`120`), Streaks, and Badges. | Adapt bottom nav into a responsive sidebar/top-nav on desktop; ensure streak/daily mission copy never shames missed days (PRD §7); integrate **Milo** entry point (later release placeholder or guided help). |
| **2** | **Illustrated World Map** | **Subject World Variant (Geography / Nature / Stories).** Dotted paths and paw-print checkpoints show clear progression. | Add locked/completed node states (`FR-005`), keyboard focus traversal (`FR-017`), and screen-reader labels for WCAG 2.2 AA. |
| **3** | **Quest Path Map + Levels Sidebar + Badges** | **Core Learning World View (PRD §5).** Winding checkpoint path, bridges, right-hand "Levels" list, and circular badges ("Math Mastermind", "Completed 10 Lessons"). | Standardize badge artwork style with Ref 1/7; add prerequisite lock indicators and boss challenge nodes at chapter ends. |
| **4** | **Landscape Child Dashboard (Dark Purple/Yellow)** | **Younger Age-Band (5–7) Tablet/Desktop Mode.** Ultra-low clutter, huge touch cards (`Reading`, `Mathematics`, `Letters`, `Science`), greeting + star/trophy summary. | Fix typo (`todays` → `today's`); verify color contrast ratios (WCAG 2.2 AA); add clear daily time goal indicator and exit/profile button. |
| **5** | **Onboarding + Activity + Skill Progress Chart** | **Parent Dashboard Analytics Reference (`FR-013`).** Week/Month/Year toggles, daily bar chart by subject (`Skill Progress`), completion metrics. | **Fix spelling (`LARNING` → `LEARNING`).** **Remove social/classroom metrics** (`25+ Students`, `Total Connect`, `Global Series of Olympiads`) from MVP as social/educator features are out of MVP scope (PRD §3.2–3.3). Re-skin in calm Parent UI palette. |
| **6** | **Learning Plan + Leaderboard** | **My Learning Plan (`FR-005`, `FR-007`) & Optional Leaderboard.** Clean counts (`Total / Completed / Pending`), category pills, circular ring progress cards. | **Remove public/global leaderboard podium for MVP** (PRD §3.3 prohibits public child profiles/social networking; §7 requires leaderboards, if ever used, to be private, optional, and non-humiliating). Replace Screen 3 with **Personal Milestones / Family Celebration** in MVP. |
| **7 & 8** | **Space-Themed Learning Worlds Hub** *(Ref 8 is duplicate of Ref 7)* | **Hero Desktop/Tablet Learning Universe.** Floating subject worlds (`Number Sphere`, `Musical Realm`, `Puzzle Zone`, `Animal Kingdom`, `World of Letters`), top **Parental Control** gate, **Volume** toggle, **Daily Study Goal progress bar** (`5 / 10 Minutes`), **Lock** icon, and **Profile switcher**. | Ideal primary desktop/tablet Learning Hub. Protect the `Parental Control` and `Lock` actions behind a Parent PIN/re-auth modal (`FR-012` / least privilege) so children cannot alter limits or switch to unauthorized profiles. |

**Design System Consolidation Rule:** References 1, 3, 4, and 7 form the official MindGrow visual backbone—light/pastel mode (Ref 1) for structured lists & mobile viewports, and immersive space/enchanted world canvases (Refs 3 & 7) for Learning Worlds—while Parent/Admin dashboards use a calm, high-contrast analytics adaptation of Ref 5.

---

## 3. Scope & Requirements Matrix (PRD Alignment)

| Priority | Functional IDs | Capabilities | Target Release |
| :--- | :--- | :--- | :--- |
| **Must (MVP Core)** | `FR-001`–`FR-008`, `FR-011`–`FR-014`, `FR-020` | Parent auth & RBAC, child profiles, verifiable parental consent, hierarchical content catalogue, prerequisite learning paths, interactive quizzes, topic mastery tracking, gamification (XP/levels/coins/badges), rule-based recommendations, server-enforced screen-time & category controls, parent reports, admin CMS + moderation workflow, security audit trail. | **Phases 1–6 (Weeks 1–12)** |
| **Should (MVP Polish / Early Follow-on)** | `FR-009`, `FR-010`, `FR-017`, `FR-019`, `FR-016` | Finite daily/weekly missions (`FR-009`), avatar customization & cosmetic inventory (`FR-010`), accessibility settings: text size, high contrast, audio instructions, keyboard nav, reduced motion (`FR-017`), parent-only actionable notifications (`FR-019`), localization scaffolding starting with English (`FR-016` Indian languages staged post-MVP validation). | **Phases 3–6** *(Localization expansion post-MVP)* |
| **Later (Post-MVP)** | `FR-015`, `FR-018`, PRD §3.2 | **Milo AI Tutor** (RAG over approved content + strict safety guardrails), knowledge tracing, dynamic quest generation, multilingual voice learning, offline activity packs & safe sync, educator/classroom tools, skill portfolio. | **Post-MVP Releases** *(Milo safety prototype explored in Phase 5)* |
| **Explicitly Excluded (MVP)** | PRD §3.3 | Unmoderated public chat, public child profiles, open social networking, targeted ads/data sale, unrestricted general-purpose AI chat, native iOS/Android apps, high-cost 3D worlds, real-time multiplayer. | **Out of Scope** |

---

## 4. Technical & System Architecture Plan

### 4.1 Modular Repository Structure (Proposed)

```text
MINDGROW/
├── frontend/                  # Next.js (App Router) + TypeScript + Tailwind CSS
│   ├── src/app/(auth)/        # Parent login, registration, verifiable consent flow
│   ├── src/app/(child)/       # Child Home, Learning Worlds, Activity/Quiz Player, Rewards, Avatar
│   ├── src/app/(parent)/      # Parent Dashboard, Progress Reports, Screen-Time & Content Rules
│   ├── src/app/(admin)/       # Admin CMS, Content Approval Queue, Audit Log Viewer
│   ├── src/components/        # Shared UI kit (accessible primitives + Child/Parent theme tokens)
│   └── src/games/             # Phaser.js mini-game scenes & bridge to Next.js state
├── backend/                   # Python + Django REST Framework (Modular Apps)
│   ├── apps/accounts/         # User, ChildProfile, ConsentRecord, RBAC, Parent PIN gate
│   ├── apps/catalogue/        # Subject, Course, Topic, LearningActivity, Approval workflow
│   ├── apps/assessments/      # Quiz, Question, QuizAttempt, scoring & hints
│   ├── apps/progress/         # LearningProgress, topic mastery model, Recommendation rules
│   ├── apps/gamification/     # XP, levels, coins, badges, Missions, Avatar Inventory
│   ├── apps/controls/         # ScreenTimePolicy, UsageEvent, server enforcement middleware
│   └── apps/audit/            # Immutable AuditEvent logging for admin & parental changes
└── start-dev.ps1              # Native local launcher (Python + Node.js, no Docker)
```

### 4.2 Core Data Model & Security Rules (PRD §12 & §13)
- **Non-guessable Identifiers:** Use **UUIDv4** on all externally exposed resources (`User`, `ChildProfile`, `LearningActivity`, `QuizAttempt`, etc.) to prevent IDOR enumeration.
- **Strict Server-Side Authorization:** Every `/api/children/{id}/...` endpoint verifies that `request.user` is either the owning verified Parent or the active Child session restricted to that single `ChildProfile` (read/play only—zero write access to `ScreenTimePolicy`, `ConsentRecord`, or sibling profiles).
- **Idempotent Reward Ledger:** `POST /api/activities/{id}/complete`, `POST /api/quizzes/{id}/attempts`, and `POST /api/missions/{id}/claim` use transactional locks/idempotency keys so replaying API requests cannot farm XP or coins.
- **Data Minimization:** Store only necessary learner state (no raw behavioral telemetry beyond minimal `UsageEvent` timestamps required to enforce daily limits and render parent summaries).

---

## 5. Phased 12-Week Implementation Plan

### Phase 1: Foundation, Design System & Core Identity (Weeks 1–2)
**Goal:** Establish secure architecture, consent-compliant auth, database schema, and the responsive UI design system.
- **Stakeholder & UX Prep:** Confirm open decisions (age bands, curriculum standards, hosting region, DPDP legal checklist); finalize wireframes & component tokens uniting Refs 1, 3, 4, 5, and 7.
- **Backend & Data:** Initialize Django + DRF, SQLite (local dev) / native PostgreSQL (staging & prod) with UUID models, native environment config, and CI pipeline (lint + Django tests). Implement `accounts` (`User`, `ChildProfile`, `ConsentRecord`) and `audit` (`AuditEvent`) apps (`FR-001`, `FR-002`, `FR-003`, `FR-020`), Parent PIN gate, and RBAC (`Child`, `Parent`, `Admin`).
- **Frontend:** Initialize Next.js + TypeScript + Tailwind CSS + Framer Motion (with `prefers-reduced-motion` hook); build auth/onboarding screens and Child Profile selector/creator.
- **Exit Criteria:** Parent can register, provide recorded consent, create a child profile, and switch into an isolated child session; all actions audited; automated auth/RBAC tests pass.

### Phase 2: Learning Core, CMS & Activity/Quiz Engine (Weeks 3–4)
**Goal:** Deliver the structured curriculum, admin authoring/moderation workflow, interactive quizzes, and progress tracking.
- **Backend:** Implement `catalogue` (`Subject`, `Course`, `Topic`, `LearningActivity` with draft/review/published/archived states), `assessments` (`Quiz`, `Question`, `QuizAttempt`), `progress` (`LearningProgress`), and Cloud Object Storage + CDN approved media delivery (`FR-004`–`FR-007`, `FR-014`).
- **Frontend:** Build **Child Home Dashboard** (Ref 1 & Ref 4 responsive variants), **Learning World Map** (Ref 3 & Ref 7 spatial canvas + structured topic list fallback), **Activity Player** (instructions, audio, hints, retry/completion), and **Admin Console**.
- **Exit Criteria:** Admin can author and publish a subject/topic/activity/quiz; child can browse unlocked topics, complete an activity, take a quiz, and see persisted progress.

### Phase 3: Gamification & Phaser.js Mini-Games (Weeks 5–6)
**Goal:** Make learning rewarding and interactive without manipulative dark patterns.
- **Backend:** Implement `gamification` (`XP`, `Level`, `Coins`, `Badges`, `Mission` / `MissionProgress`, `Reward` / `Inventory`) (`FR-008`, `FR-009`, `FR-010`) with server-side idempotency and finite mission caps.
- **Frontend & Game Layer:** Integrate **Phaser.js** wrapper inside Next.js for 2D mini-games (Math/Pattern/Word scenes) with keyboard/touch fallbacks; build **Rewards & Badges Screen**, **Avatar Customization Drawer**, and **Boss Challenge** checkpoints.
- **Exit Criteria:** Completing lessons/quizzes/mini-games reliably awards XP, coins, levels, badges, and mission progress; API replay attacks cannot duplicate rewards.

### Phase 4: Parental Controls, Screen-Time Enforcement & Reports (Weeks 7–8)
**Goal:** Give parents full visibility and enforceable control over healthy usage.
- **Backend:** Implement `controls` (`ScreenTimePolicy`, `UsageEvent`) (`FR-012`), server-side screen-time/schedule/category enforcement middleware, parent summary & trend endpoints (`FR-013`), Redis/Celery async job pipeline if needed, parent notifications (`FR-019`), and DPDP data export/deletion workflows.
- **Frontend:** Build **Parent Dashboard** (calm analytics UI adapted from Ref 5 Screen 3), **Parental Controls Panel**, and wire the Child Hub **Daily Study Goal bar** & **Parental Control / Lock** buttons (Ref 7) to server-enforced policies.
- **Exit Criteria:** Server blocks child activity access when daily limit/schedule expires; child cannot bypass controls via client manipulation or direct API calls; parent reports match logged attempts.

### Phase 5: Adaptive Recommendations & Milo AI Safety Prototype (Weeks 9–10)
**Goal:** Personalize learning paths transparently and safely prototype the Milo AI tutor.
- **Backend (MVP Adaptive Engine):** Implement topic-level learner model (correctness, difficulty, recency, attempts, hints, transfer) and rule-based recommendation engine (`FR-011`) with human-readable explanations for parents.
- **AI Prototype (Feature-Flagged — PRD §8.3 & §14):** Build isolated **Milo AI Tutor** prototype using RAG over approved educational content only, Socratic hints, input/output moderation, prompt-injection filters, rate limits, zero PII collection, and a safe exit/report button.
- **Frontend:** Surface "Recommended for You" cards with parent-visible rationale; add Accessibility Settings (`FR-017`: font scaling, high contrast, audio toggle, reduced motion).
- **Exit Criteria:** Recommendation API dynamically adapts next-step suggestions based on quiz/activity outcomes; Milo prototype passes adversarial safety test suite in staging.

### Phase 6: Verification, Accessibility, Security Hardening & Launch Prep (Weeks 11–12)
**Goal:** Validate performance, child safety, accessibility, browser compatibility, and operational readiness.
- **Testing & QA:** Security & IDOR audit, DPDP consent/deletion verification, WCAG 2.2 AA accessibility check, load testing targeting **p95 < 2s**, cross-browser/device matrix testing, and PostgreSQL backup/restore drill.
- **Pilot Readiness:** Educator content review & seed curriculum; baseline pilot metrics capture (PRD §16).
- **Exit Criteria:** All 12 MVP Acceptance Criteria (PRD §15) verified; zero Critical/High security or child-safety findings; deployment runbook and monitoring active.

---

## 6. Governance, Risk Register & Compliance Checkpoints

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| **Gamification becomes distracting or manipulative** | Hurts learning outcomes & parent trust | Award XP for mastery/effort, not idle time; cap daily missions; zero punitive streak-loss messaging; omit public leaderboards in MVP. |
| **Child bypasses screen-time or parental locks** | Regulatory & trust failure | Enforce all schedules, limits, and category filters on the Django API layer (`controls` middleware), backed by Parent PIN/session separation. |
| **UI mismatch across 8 visual concepts** | Fragmented UX & accessibility failures | Establish a single unified Tailwind token system + shared component library before Phase 2; audit contrast on dark/colorful game themes. |
| **Child data exposure / DPDP non-compliance** | Legal liability | Minimize stored data, use UUIDs, encrypt at rest/in transit, require verifiable parental consent (`FR-003`), audit sensitive changes (`FR-020`), complete legal review pre-pilot. |
| **Scope creep (3D worlds, native apps, full AI)** | Missed 12-week MVP timeline | Strictly enforce PRD §3.3 exclusions; keep 2D Phaser scenes lightweight; gate Milo AI behind staging safety sign-off. |
| **Poor performance on low-end mobile/tablet devices** | High drop-off in target demographic | Compress/lazy-load illustrated world assets via CDN, paginate catalogues, and test on throttled mid-tier Android/tablet viewports. |

---

## 7. Open Decisions & Next Deliverables Required Before Kickoff

Per PRD Sections 18 and 20, the following items must be finalized with stakeholders before Phase 1 development begins:
1. **Age-Band Granularity:** Confirm exact MVP age tiers (recommended: **Early Learners 5–7** vs. **Explorers 8–12**).
2. **Curriculum & Subject Alignment:** Confirm initial MVP subjects and curriculum alignment (e.g., CBSE/NCERT/ICSE or general foundational skills).
3. **Launch Region, Languages & Legal Sign-Off:** Confirm launch geography (India / DPDP Act compliance), initial language scope, and schedule qualified legal + educator reviews before any real-child pilot.
4. **Hosting & Media Budget:** Confirm cloud provider, object storage/CDN, and expected concurrent user volume for the `< 2s` p95 target.
5. **Immediate Pre-Build Deliverables:** Page-by-page wireframes reconciling Refs 1–7, detailed PostgreSQL ERD & permission matrix, OpenAPI spec, and Phase 1–2 sprint backlog.
