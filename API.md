# OmaniAI — API.md

توثيق كل نقاط الوصول في الخادم، مأخوذ من الكود الفعلي (`routes/*.php` والـ Controllers). أسماء المسارات والحقول بالإنجليزي لأنها كود، والشرح بالعربي مع الإنجليزي.
Documentation of every backend endpoint, generated from the real code.

> ⚠️ **محلي فقط / Local only:** الخادم يعمل حالياً على `http://127.0.0.1:8000` فقط، ولا يمكن الوصول إليه من الإنترنت حتى يتم نشر المشروع.
> The server currently runs only on `http://127.0.0.1:8000` (localhost) and is not reachable from the internet until it is deployed.

## المحتويات / Contents
1. [Public API v1 (for developers)](#1-public-api-v1)
2. [Website assistant (JSON)](#2-website-assistant-json)
3. [Accounts / Auth](#3-accounts--auth)
4. [Settings & API keys](#4-settings--api-keys)
5. [Admin](#5-admin)
6. [Other pages & language](#6-other-pages--language)
7. [⚠️ Review notes](#7-review-notes)

---

## 1. Public API v1

**Base URL:** `http://127.0.0.1:8000/api/v1` (local only)
**المصادقة / Auth:** `Authorization: Bearer YOUR_API_KEY` — مفتاح Sanctum من «الإعدادات ← مفاتيح API». Bearer key only; a browser session is **not** accepted (`config/sanctum.php` → `guard => []`).
**على كل المسارات / On every route:** `auth:sanctum` + `api.active` (account not suspended & email verified) + ability `ai:chat` + `throttle:api-key` (60/min **per key**, `AI_API_RATE_LIMIT_PER_MINUTE`).
**اللغة / Language:** English by default; Arabic with `Accept-Language: ar`.
**CORS:** closed by default (`CORS_ALLOWED_ORIGINS` empty) — keys are for servers only.
**شكل الخطأ / Error shape:** `{"error": {"code": "...", "message": "...", "details": {...}?}}`

### إرسال رسالة للمساعد النصي / Text assistant
- **Route:** `POST /api/v1/ai/chat` — **Status:** قيد التجربة / in testing (works locally; successful Kimi replies not yet tested with a real key)
- **Who can use it:** API key owner (verified, not suspended)
- **Requires:**
  - `message`: string — **required**, max 8000 chars (`ai.max_message_chars`) / النص المُرسل
  - `task`: string — optional, `chat` (default) | `summarize` | `write` / الوضع
  - `history`: array — optional, max 20 items, each `{role: "user"|"assistant", content: string ≤ 8000}` / رسائل سابقة
- **Returns on success (200):** `{"data": {"reply", "truncated", "model"}, "usage": {"prompt_tokens", "completion_tokens", "remaining_today"}}` — reply capped at `KIMI_MAX_COMPLETION_TOKENS` (default 1024); `truncated: true` if cut.
- **Returns on failure:** `401 unauthenticated` · `403 account_inactive` / `forbidden` · `422 validation_failed` (+details) · `429 rate_limited` / `daily_limit_reached` (+`Retry-After`) · `502/503 ai_unavailable` (incl. no Kimi key on server) · `504 ai_timeout` · `405 method_not_allowed` · `500 internal_error`
- **Logged:** one `ai_requests` row (user, `api_key_id`, time, tokens, status, latency) — **no request/reply text**.

### استخدام اليوم / Usage
- **Route:** `GET /api/v1/usage`
- **Who can use it:** API key owner
- **Requires:** nothing
- **Returns on success (200):** `{"data": {"daily_limit", "used_today", "remaining_today", "resets_at", "rate_limit_per_minute"}}` — daily limit is **shared** by the website and all keys (`AI_DAILY_LIMIT`, default 100).
- **Returns on failure:** `401` · `403` · `429 rate_limited`

---

## 2. Website assistant (JSON)

### محادثة المساعد من الموقع / Assistant chat (website)
- **Route:** `POST /assistant/chat`
- **Who can use it:** logged-in, verified, not suspended user (session + CSRF)
- **Requires:** `task`: string — **required** (`chat`|`summarize`|`write`) · `message`: string — **required**, ≤ 8000 · `history`: array — optional, ≤ 20 (`user`|`assistant` only)
- **Returns on success (200):** `{"reply", "truncated", "remainingToday"}`
- **Returns on failure:** `401` (guest) · `403` (unverified) · `422` (`{message, errors}`) · `429` (20/min `throttle:assistant`, or daily limit) · `502/503/504` with a translated `message`
- **Logged:** `ai_requests` row with `channel = web` — no text.

---

## 3. Accounts / Auth

### تسجيل حساب / Register
- **Route:** `POST /register` (page: `GET /register`)
- **Who can use it:** guests only
- **Requires:** `name`: string ≤ 255 · `email`: email, lowercase, unique · `password` + `password_confirmation`: min 8, letters + numbers (+ not breached in production)
- **Returns on success:** redirect to `/dashboard` → `/verify-email` (verification email sent; logged to `storage/logs/laravel.log` locally)
- **Returns on failure:** validation errors (Arabic/English) · **rate limit per IP: 5/min and 20/hour** (`throttle:register`) → form error `auth.register_throttle` (JSON clients: `429` + `Retry-After`)

### تسجيل الدخول / Log in
- **Route:** `POST /login` (page: `GET /login`)
- **Who can use it:** guests only
- **Requires:** `email` · `password` · `remember`: boolean (optional)
- **Returns on success:** redirect to intended page / `/dashboard`
- **Returns on failure:** `auth.failed`; locked after 5 failed attempts per email+IP (`auth.throttle`); suspended accounts get `auth.suspended` (checked only after a correct password)

### تسجيل الخروج / Log out
- **Route:** `POST /logout` — **Who:** logged-in user — **Returns:** redirect to `/`

### تأكيد البريد / Email verification
- **Routes:** `GET /verify-email` (notice) · `GET /verify-email/{id}/{hash}` (signed link, `throttle:6,1`) · `POST /email/verification-notification` (resend, `throttle:6,1`)
- **Who can use it:** logged-in user (the link only works for its own account)
- **Returns on failure:** `403` for an invalid/expired signature or another user's link

### نسيت / إعادة تعيين كلمة المرور / Password reset
- **Routes:** `POST /forgot-password` (`email`) · `GET /reset-password/{token}` · `POST /reset-password` (`token`, `email`, `password`, `password_confirmation`)
- **Who can use it:** guests only
- **Returns on success:** `POST /forgot-password` always answers with the same message ("A reset link will be sent if the account exists.") — it does **not** reveal whether an email is registered.
- **Returns on failure:** validation errors · `passwords.token` (invalid/expired link) · `passwords.throttled` (one reset email per 60 s)

### تأكيد كلمة المرور / Confirm password
- **Route:** `POST /confirm-password` (page: `GET /confirm-password`) — **Who:** logged-in user — **Requires:** `password`

---

## 4. Settings & API keys

### الملف الشخصي / Profile
- **Routes:** `GET /settings/profile` · `PATCH /settings/profile` (`name`, `email` unique) · `DELETE /settings/profile` (`password` = current password)
- **Who can use it:** logged-in user — **own account only** (`$request->user()`)
- **Notes:** changing the email resets verification; `role` / `suspended_at` cannot be set from this form.

### كلمة المرور / Password
- **Route:** `PUT /settings/password` (page `GET /settings/password`)
- **Who can use it:** logged-in user, own account
- **Requires:** `current_password` · `password` + `password_confirmation` (same rules as register)

### المظهر / Appearance
- **Route:** `GET /settings/appearance` — page only (stored in the browser)

### مفاتيح API / API keys
- **Routes:** `GET /settings/api-keys` · `POST /settings/api-keys` (`throttle:10,1`) · `DELETE /settings/api-keys/{apiKey}`
- **Who can use it:** logged-in **verified** user — **own keys only** (other users' key ids return `404`)
- **Requires (POST):** `name`: string — required, ≤ 50
- **Returns on success:** POST renders the page with `newKey` **once** (format `ID|omni_...`; never stored in the session or in plain text in the DB — only its SHA-256 hash + `last_four`). DELETE redirects with `success`.
- **Returns on failure:** `name` validation error; `api_keys.limit` when the user already has 5 keys; `404` for someone else's key.

---

## 5. Admin

**على كل المسارات / On every route:** `auth` + `verified` + `admin` (non-admins get `403`). Each action is written to the log as `admin.user.*` (admin id, user id, IP).

### قائمة المستخدمين / User list
- **Route:** `GET /admin/users?search=`
- **Who can use it:** admin
- **Requires:** `search`: string — optional, ≤ 100 (matches name or email; `%`/`_` treated literally)
- **Returns on success:** page with 20 users per page: `id, name, email, role, email_verified, suspended, created_at` (no password/token fields)

### تعليق / إعادة تفعيل / Suspend / reactivate
- **Routes:** `PATCH /admin/users/{user}/suspend` · `PATCH /admin/users/{user}/activate`
- **Who can use it:** admin, **not on their own account** (`403`)
- **Returns on success:** redirect with `success`. A suspended user is logged out immediately and their API keys stop working.

### تغيير الدور / Change role
- **Route:** `PATCH /admin/users/{user}/role`
- **Who can use it:** admin, **not on their own account** (`403`) — so the platform always keeps at least one admin
- **Requires:** `role`: `user` | `admin`
- **Returns on failure:** `role` validation error; `403` on own account

---

## 6. Other pages & language

| Route | Who | What |
|---|---|---|
| `GET /` | public | Landing page |
| `POST /locale/{ar\|en}` | public (`throttle:30,1`) | Saves the interface language in the session; other values → `404` |
| `GET /dashboard` | logged-in, verified | Dashboard |
| `GET /assistant` | logged-in, verified | Text assistant page (shows only whether the AI key is configured, never the key) |
| `GET /developers` | logged-in, verified | Developer guide (real limits from config; examples use `YOUR_API_KEY`) |
| `GET /usage?channel=web\|api&status=success\|error` | logged-in, verified — **own requests only** | Usage log (25 per page) + today / 7-day totals. Metadata only, no request/reply text. Invalid filter → validation error |
| `GET /admin/usage` | admin only (`403` otherwise) | Per-user totals for the last 7 days (requests, API requests, errors, tokens, last request) |
| `GET /up` | public | Laravel health check |

---

## 7. Review notes

Gaps found while documenting (not fixed in this file):

- ✅ Fixed in Stage 8: `POST /register` is now limited per IP (5/min, 20/hour).
- ℹ️ `POST /confirm-password`, `PUT /settings/password`, `DELETE /settings/profile` check the current password but have no route throttle (the user must already be logged in).
- ℹ️ API keys have no expiry date (`sanctum.expiration = null`).

- ℹ️ Web error pages (`resources/views/errors/`) are bilingual and branded; `/api/*` errors stay JSON.

_Last updated: 2026-10-21 (Stage 8)._
