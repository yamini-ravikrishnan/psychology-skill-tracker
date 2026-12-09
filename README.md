# Psychology Skill Tracker

An academic skill-development, double-verification, and reflective accountability platform designed exclusively for **one Student** and **one Professor**, built on the authoritative 12-week psychology syllabus (*6 Foundations • 12 Weeks • 24 Sessions*).

---

## 1. Architecture & Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide Icons
- **Backend & Persistence:** Supabase Authentication, Supabase PostgreSQL (Row Level Security + Triggers + Atomic RPCs), Supabase Private Storage (`academic-evidence`)
- **Testing:** Vitest

---

## 2. Strict Two-Account Security Model

1. **Zero Public Signup:** Public registration must be disabled in Supabase Auth, and `public.profiles` has no client `INSERT`/`DELETE` RLS policies.
2. **PostgreSQL Uniqueness Lock:** `CREATE UNIQUE INDEX idx_profiles_one_account_per_role ON public.profiles (role_code)` guarantees at most **1 student** and **1 professor** can ever exist in `public.profiles`.
3. **Immutable Role Assignment:** `trg_protect_profile_role` prevents any authenticated user from altering `role_code` or `email`.
4. **Server-Enforced Double Verification:**
   - Stage 1 (`student_submit_practical` RPC) records immutable `submission_versions`, locks `evidence_files` (`is_preserved_version = true`), and inserts `student_verifications`.
   - Stage 2 (`professor_verify_practical` RPC) validates `public.is_professor()`, checks Stage 1 completion, records `professor_verifications` + `feedback`, and transitions status to `fully_verified` or `revision_required`.
   - `trg_enforce_double_verification` blocks students from setting `fully_verified` or `revision_required` even via direct REST API calls.
5. **Private Storage Only:** All evidence files and weekly memory photos live in the private `academic-evidence` bucket and are accessed strictly via short-lived signed URLs (`createSignedUrl`).

See [docs/PROVISIONING.md](docs/PROVISIONING.md) for the administrator provisioning workflow.

---

## 3. Setup Instructions

### Prerequisites
- Node.js LTS (v20+) and npm
- A Supabase project (PostgreSQL + Auth + Storage)

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Automated One-Command Setup (Recommended)
Run the interactive setup script, which writes `.env.local`, optionally applies `supabase/setup_all.sql` and disables public signups (if a Supabase Personal Access Token is supplied, or guides you through one SQL paste), provisions the two authorised accounts, and runs live RLS/storage verification:
```bash
npm run setup
```

### Manual Database & Provisioning Alternative
If you prefer manual steps:
1. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Paste `supabase/setup_all.sql` once in the Supabase SQL Editor (or run `001`–`004` in order).
3. Disable *"Allow new users to sign up"* in **Supabase Dashboard → Authentication → Providers → Email**.
4. Run `npm run provision:accounts` with temporary `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
5. Run `npm run verify:live` to confirm RLS and private storage protections.

---

## 4. Running & Testing

### Development Server
```bash
npm run dev
```

### Type Check & Production Build
```bash
npm run lint
npm run build
```

### Automated Unit Tests
```bash
npm test
```

### Manual End-to-End Verification Checklist
1. **Login Security:** Verify unprovisioned emails cannot sign up or log in; verify no role switcher exists in UI.
2. **Student Permissions:** Update session progress/notes, create & edit a Daily Learning Log entry (confirm `Edit History` snapshots the old text), upload private evidence, complete Stage 1 self-verification, capture a Weekly Memory page, add a Jar of Wins star, and seal a Dear Future Me letter.
3. **Professor Permissions:** Sign in as Professor; confirm Student records and logs are read-only; approve a proposed practical activity; request revisions on a practical submission, then verify Student resubmits `v2` (confirm `v1` files & comments remain preserved); approve `v2` to confirm `fully_verified` status; acknowledge a Weekly Memory page.
4. **Private Storage:** Inspect network requests on image/PDF previews and confirm expiring `token=...` signed URLs are used (not public URLs).
5. **Mobile Responsiveness:** Test at 375px viewport width to verify drawer navigation and zero horizontal overflow.

---

## 5. Deployment Instructions

1. Build the static frontend:
   ```bash
   npm run build
   ```
2. Deploy `dist/` to Vercel, Netlify, or Cloudflare Pages with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` configured as environment variables (do **not** add `SUPABASE_SERVICE_ROLE_KEY` to frontend hosting).
3. Configure SPA fallback rewrite (`/* -> /index.html`) so React Router deep links (e.g., `/sessions/5`, `/memories`) resolve cleanly.

---

## 6. Items Awaiting Environment Configuration

The complete frontend, backend SQL migrations, RLS policies, private storage policies, syllabus seed, and provisioning script are implemented in this repository. Before live production use in your environment, the following external items must be supplied by the project owner:

1. **Node.js Runtime (Local Machine):** Install Node.js LTS to run `npm install`, `npm run build`, `npm test`, and `npm run dev` locally.
2. **Supabase Project Credentials (`.env.local`):** Supply your own `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. **Database Migration Execution:** Apply `001_schema.sql` through `004_seed_syllabus.sql` to your Supabase project.
4. **Two-Account Provisioning:** Run `npm run provision:accounts` with your temporary `SUPABASE_SERVICE_ROLE_KEY` to create the Student and Professor accounts and disable public signups in Supabase Auth.
5. **Professor Approval of Proposed Practical Activities:** The 24 practical exercises seeded in `004_seed_syllabus.sql` are explicitly marked *Proposed Activity — Awaiting Professor Approval* until the Professor reviews and approves them inside the app.
