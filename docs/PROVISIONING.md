# Strict Two-Account Provisioning Guide

Psychology Skill Tracker enforces a **two-account academic covenant** (exactly one **Student** and one **Professor**). Public registration, third-account creation, and user-controlled role switching are disabled at both the Supabase Auth layer and the PostgreSQL schema layer.

## Security Architecture

1. **PostgreSQL Uniqueness Lock (`001_schema.sql`)**
   - `public.roles` accepts only `'student'` and `'professor'`.
   - `public.profiles` has a `UNIQUE INDEX` on `(role_code)`, making it mathematically impossible for PostgreSQL to store more than one student profile and one professor profile.
   - A `BEFORE UPDATE` trigger (`trg_protect_profile_role`) blocks authenticated users from modifying their `role_code` or `email`.

2. **Row Level Security (`002_rls_and_rpcs.sql`)**
   - `public.profiles` has **no `INSERT` or `DELETE` policies** for `anon` or `authenticated` roles. Only an administrator holding the `SUPABASE_SERVICE_ROLE_KEY` can provision profiles.
   - If an unprovisioned Auth user somehow existed without an active row in `public.profiles`, `public.is_authorized_member()` returns `false` and all tables deny access.

3. **Supabase Dashboard Configuration**
   - In **Supabase Dashboard -> Authentication -> Providers -> Email**:
     - **Turn OFF** *"Allow new users to sign up"* (or *"Enable Email Signup"*).
   - Keep **Email Confirmations** enabled; the admin script confirms the two provisioned addresses during creation.

---

## How an Administrator Provisions the Two Accounts

1. **Ensure SQL migrations `001_schema.sql` through `004_seed_syllabus.sql` have been applied** to your Supabase PostgreSQL database.
2. **Temporarily export administrator credentials** in your local shell (never commit keys or passwords to Git, and never prefix `SUPABASE_SERVICE_ROLE_KEY` with `VITE_`):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. **Run the provisioning script**:
   ```bash
   npm run provision:accounts
   ```
4. **Enter the Student and Professor emails, full names, and strong passwords when prompted** (minimum 10 characters).
5. **Verify output**: The script prints a summary table showing one `student` and one `professor` row in `public.profiles`, and writes a system entry to `public.audit_events`.
6. **Clear temporary shell variables** after provisioning. Passwords are stored exclusively as salted hashes inside Supabase Auth (`auth.users`) and never appear anywhere in application source code or repository files.
