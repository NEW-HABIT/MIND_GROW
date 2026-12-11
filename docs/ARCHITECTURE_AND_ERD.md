# MindGrow — Database ERD, Permission Matrix & API Contract (Phase 1 Baseline)

## 1. Entity-Relationship Diagram (PostgreSQL — UUIDv4 Keys)

```mermaid
erDiagram
    User ||--o{ ChildProfile : "parent owns"
    User ||--o{ AuditEvent : "acts on"
    ChildProfile ||--o{ ConsentRecord : "has consent"
    ChildProfile ||--o{ QuizAttempt : "submits"
    ChildProfile ||--o{ LearningProgress : "tracks"
    ChildProfile ||--o{ ChildInventory : "owns cosmetics"
    ChildProfile ||--o{ MissionProgress : "completes"
    ChildProfile ||--o{ ScreenTimePolicy : "governed by"
    ChildProfile ||--o{ UsageEvent : "logs minimal usage"
    ChildProfile ||--o{ Recommendation : "receives"

    Subject ||--o{ Course : "contains"
    Course ||--o{ Topic : "contains"
    Topic ||--o{ LearningActivity : "includes"
    Topic ||--o{ Quiz : "assessed by"
    Topic ||--o{ LearningProgress : "measured at"
    Quiz ||--o{ Question : "contains"
    Quiz ||--o{ QuizAttempt : "targeted by"
    Reward ||--o{ ChildInventory : "unlocked as"
    Mission ||--o{ MissionProgress : "tracked via"
```

### Core Phase 1 Tables
- `User`: `id (UUID)`, `email`, `phone`, `password_hash`, `role (parent | educator | admin)`, `parent_pin_hash`, `is_active`, `created_at`
- `ChildProfile`: `id (UUID)`, `parent_id (FK -> User)`, `display_name`, `age_band (early_5_7 | explorer_8_12)`, `interests (JSONB)`, `language`, `avatar_config (JSONB)`, `xp`, `level`, `coins`, `created_at`
- `ConsentRecord`: `id (UUID)`, `child_id (FK -> ChildProfile)`, `parent_id (FK -> User)`, `consent_status (pending | granted | withdrawn)`, `policy_version`, `verification_method`, `consented_at`, `withdrawn_at`
- `AuditEvent`: `id (UUID)`, `actor_user_id (FK -> User)`, `action`, `target_type`, `target_id (UUID)`, `metadata (JSONB)`, `created_at`

---

## 2. Least-Privilege Permission Matrix

| Resource / Action | Child Session | Parent / Guardian | Educator *(Later)* | Admin / Content Manager |
| :--- | :--- | :--- | :--- | :--- |
| Register / Login Parent Account | Deny | Allow | Allow (own) | Allow (own) |
| Create / Update / Delete ChildProfile | Deny | Allow (own children only) | Deny | Read/Support only (audited) |
| Manage ConsentRecord (Grant / Withdraw) | Deny | Allow (own children only) | Deny | Read audit state |
| View Child Dashboard & Assigned Catalogue | Allow (own profile, consent=granted) | Allow (linked children) | Allow (assigned class) | Allow (preview/QA) |
| Complete Activity / Submit Quiz / Claim Reward | Allow (own profile, within screen policy) | Deny | Deny | Deny |
| View Parent Progress Reports & Explanations | Deny | Allow (linked children) | Allow (authorized class) | Aggregate/support only |
| Configure ScreenTimePolicy & Content Rules | Deny | Allow (linked children, PIN-gated) | Deny | Deny |
| Create / Review / Publish / Archive Content | Deny | Deny | Curate *(later)* | Allow (audited) |
| View AuditEvent Log | Deny | Own child settings log | Deny | Allow (full security log) |

---

## 3. Phase 1 API Contract Summary

### Authentication & Parental Gate
- `POST /api/auth/register-parent/` — Register parent account (`email`, `password`, `full_name`, optional `phone`, `parent_pin`). Returns JWT tokens + user profile.
- `POST /api/auth/login/` — Authenticate parent/admin (`email`, `password`).
- `POST /api/auth/logout/` — Revoke/blacklist refresh token.
- `POST /api/auth/verify-pin/` — Verify 4-digit Parent PIN to unlock Parent Dashboard / Parental Controls from a shared device.

### Child Profiles & Verifiable Parental Consent
- `GET /api/children/` — List child profiles owned by authenticated parent.
- `POST /api/children/` — Create child profile + initial `ConsentRecord` (`display_name`, `age_band`, `interests`, `language`, `consent_accepted`, `policy_version`).
- `GET /api/children/{id}/` — Retrieve single child profile (strictly parent-owned or active child session).
- `PATCH /api/children/{id}/` — Update child profile (Parent only).
- `POST /api/children/{id}/select/` — Issue scoped child-session context token (read/play only; requires active `ConsentRecord` status = `granted`).
- `POST /api/children/{id}/consent/` — Grant or withdraw verifiable parental consent (logged to `AuditEvent`).

### Audit & Health
- `GET /api/health/` — Service & database readiness check.
- `GET /api/audit/` — Parent-scoped or Admin-scoped security audit history.
