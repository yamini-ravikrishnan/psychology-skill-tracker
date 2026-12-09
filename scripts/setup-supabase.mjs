#!/usr/bin/env node
/**
 * One-Stop Automated Setup for Psychology Skill Tracker
 *
 * Automates:
 * 1. Validating Supabase URL, Anon/Publishable Key, and Service Role / Secret Key
 * 2. Writing .env.local (with ONLY VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY)
 * 3. Detecting whether schema/syllabus exists or table privileges need granting
 *    - Automatically applies SQL & disables public signups when SUPABASE_ACCESS_TOKEN is given
 *    - Otherwise pauses cleanly with the exact minimal SQL file to run and re-verifies before continuing
 * 4. Provisioning the strict two accounts (Student & Professor)
 * 5. Running live RLS, syllabus count, private-storage, and real sign-in verification
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { createClient } from '@supabase/supabase-js';
import { loadLocalEnv, runLiveVerification, verifyRoleLogins } from './verify-live.mjs';

const ROLE_ACCOUNTS = {
  student: {
    username: 'yamini',
    email: 'yamini@psychology.internal',
    academicTitle: 'Psychology Student',
  },
  professor: {
    username: 'professor',
    email: 'professor@psychology.internal',
    academicTitle: 'Faculty Supervisor & Reviewer',
  },
};

function extractProjectRef(supabaseUrl) {
  try {
    const hostname = new URL(supabaseUrl).hostname;
    return hostname.split('.')[0];
  } catch {
    return null;
  }
}

function validateServiceRoleKey(key) {
  if (key.startsWith('sb_publishable_')) {
    throw new Error(
      'You entered a publishable (anon) key. Please paste the service_role or sb_secret_ key.'
    );
  }
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (payload.role && payload.role !== 'service_role') {
        throw new Error(`The key provided has JWT role "${payload.role}", not "service_role".`);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('JWT role')) throw err;
    }
  }
}

function isPermissionDenied(err) {
  if (!err) return false;
  return err.code === '42501' || /permission denied/i.test(err.message || '');
}

async function askRequired(rl, label, fallback = '') {
  const prompt = fallback ? `${label} [${fallback}]: ` : `${label}: `;
  const ans = (await rl.question(prompt)).trim();
  const value = ans || fallback;
  if (!value) throw new Error(`${label} is required.`);
  return value;
}

async function askPassword(rl, label) {
  while (true) {
    const value = (await rl.question(`${label} (min 10 chars): `)).trim();
    if (value.length >= 10) return value;
    console.log(`! ${label} must be at least 10 characters.`);
  }
}

async function findUserByEmail(admin, email) {
  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

async function ensureRoleAccount(admin, { roleCode, username, email, fullName, password, academicTitle }) {
  const { data: existingProfiles, error: profErr } = await admin
    .from('profiles')
    .select('id, email, role_code, full_name')
    .eq('role_code', roleCode);
  if (profErr) throw profErr;

  if (existingProfiles && existingProfiles.length > 0) {
    const existing = existingProfiles[0];
    if (existing.email !== email) {
      const { error: authUpdateErr } = await admin.auth.admin.updateUserById(existing.id, {
        email,
        email_confirm: true,
        user_metadata: { full_name: existing.full_name, username, provisioned_role: roleCode },
      });
      if (authUpdateErr) throw authUpdateErr;

      const { error: profUpdateErr } = await admin
        .from('profiles')
        .update({ email })
        .eq('id', existing.id);
      if (profUpdateErr) throw profUpdateErr;
      console.log(`✓ Aligned ${roleCode} account to username "${username}" (existing data preserved).`);
    } else {
      console.log(`✓ ${roleCode} account ("${username}") already provisioned.`);
    }
    return { profile: existing, createdNow: false };
  }

  let user = await findUserByEmail(admin, email);
  if (!user) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, username, provisioned_role: roleCode },
    });
    if (createErr) throw createErr;
    user = created.user;
    console.log(`✓ Created Supabase Auth user for username "${username}" (${roleCode}).`);
  }

  const { data: profile, error: insertErr } = await admin
    .from('profiles')
    .insert({
      id: user.id,
      email,
      full_name: fullName,
      role_code: roleCode,
      academic_title: academicTitle,
      is_active: true,
    })
    .select()
    .single();
  if (insertErr) throw insertErr;

  await admin.from('audit_events').insert({
    actor_id: null,
    actor_role: 'system',
    event_type: 'account_provisioned',
    entity_type: 'profile',
    entity_id: profile.id,
    summary: `Administrator provisioned authorised ${roleCode} account (username: ${username}).`,
  });

  console.log(`✓ Linked ${roleCode} profile (${fullName}).`);
  return { profile, createdNow: true };
}

async function runSqlFileViaManagementApi(projectRef, accessToken, relativeSqlPath) {
  const sqlPath = path.resolve(process.cwd(), relativeSqlPath);
  const sql = fs.readFileSync(sqlPath, 'utf8');

  console.log(`• Applying ${relativeSqlPath} via Supabase Management API...`);
  const queryRes = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });

  if (!queryRes.ok) {
    const text = await queryRes.text();
    throw new Error(`Management API SQL execution failed (${queryRes.status}): ${text}`);
  }
  console.log(`✓ Applied ${relativeSqlPath}.`);
}

async function disableSignupsViaManagementApi(projectRef, accessToken) {
  console.log('• Disabling public signups via Supabase Management API...');
  const authRes = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ disable_signup: true }),
  });
  if (!authRes.ok) {
    const text = await authRes.text();
    console.warn(`! Could not disable public signups automatically (${authRes.status}): ${text}`);
    console.warn(
      '  Please turn OFF "Allow new users to sign up" manually in Supabase Auth Settings.'
    );
  } else {
    console.log('✓ Public user signups disabled in Supabase Auth.');
  }
}

async function ensureDatabaseReady(admin, rl, supabaseUrl) {
  let cachedToken = (process.env.SUPABASE_ACCESS_TOKEN || '').trim();
  const projectRef = extractProjectRef(supabaseUrl);

  while (true) {
    const { error: profErr } = await admin
      .from('profiles')
      .select('id', { count: 'exact', head: true });
    const { count: foundCount, error: foundErr } = await admin
      .from('foundations')
      .select('id', { count: 'exact', head: true });

    if (!profErr && !foundErr && foundCount === 6) {
      console.log('✓ Database schema, table privileges, and 6-foundation syllabus verified.');
      return;
    }

    const needsOnlyGrants = isPermissionDenied(profErr);
    const targetSql = needsOnlyGrants ? 'supabase/fix_permissions.sql' : 'supabase/setup_all.sql';

    if (!cachedToken) {
      console.log(
        needsOnlyGrants
          ? '\nDatabase tables already exist, but service_role/authenticated privileges need granting.'
          : '\nDatabase schema or syllabus seed is not complete yet.'
      );
      cachedToken = (
        await rl.question(
          `Optional: Paste Supabase Personal Access Token (sbp_...) to auto-apply ${targetSql},\nor press Enter to run ${targetSql} in Supabase SQL Editor: `
        )
      ).trim();
    }

    if (cachedToken && projectRef) {
      await runSqlFileViaManagementApi(projectRef, cachedToken, targetSql);
      if (!needsOnlyGrants) {
        await disableSignupsViaManagementApi(projectRef, cachedToken);
      }
      continue;
    }

    console.log('\nRun this single file in Supabase Dashboard → SQL Editor:');
    console.log(`  File: ${targetSql}`);
    if (!needsOnlyGrants) {
      console.log(
        'Also confirm Authentication → Providers → Email → "Allow new users to sign up" is OFF.'
      );
    }
    await rl.question(`\nPress Enter after running ${targetSql} in SQL Editor...`);
  }
}

async function main() {
  loadLocalEnv('.env.local');
  const rl = readline.createInterface({ input, output });

  try {
    console.log('\n=== Psychology Skill Tracker — Automated Setup ===\n');

    const supabaseUrl = await askRequired(
      rl,
      'Supabase Project URL (https://<ref>.supabase.co)',
      process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
    );
    const anonKey = await askRequired(
      rl,
      'Supabase Anon / Publishable Key',
      process.env.VITE_SUPABASE_ANON_KEY || ''
    );

    let serviceRoleKey = '';
    while (true) {
      serviceRoleKey = await askRequired(
        rl,
        'Supabase Service Role / Secret Key (held in memory only, never saved to .env.local)',
        process.env.SUPABASE_SERVICE_ROLE_KEY || ''
      );
      try {
        validateServiceRoleKey(serviceRoleKey);
        break;
      } catch (err) {
        console.log(`! ${err.message}`);
        process.env.SUPABASE_SERVICE_ROLE_KEY = '';
      }
    }

    const envLocalPath = path.resolve(process.cwd(), '.env.local');
    fs.writeFileSync(
      envLocalPath,
      `VITE_SUPABASE_URL=${supabaseUrl}\nVITE_SUPABASE_ANON_KEY=${anonKey}\n`,
      'utf8'
    );
    console.log('✓ Wrote .env.local safely (frontend keys only).');

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify Admin Auth works with the provided Service Role / Secret key immediately
    const { error: adminAuthErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
    if (adminAuthErr) {
      throw new Error(
        `Supabase rejected the Service Role / Secret key for Admin Auth: ${adminAuthErr.message}`
      );
    }
    console.log('✓ Service Role / Secret key authenticated with Supabase Auth Admin.');

    await ensureDatabaseReady(admin, rl, supabaseUrl);

    console.log('\n--- Provisioning the Strict Two Accounts (Usernames: yamini & professor) ---');
    const { data: currentProfiles, error: listProfErr } = await admin
      .from('profiles')
      .select('email, role_code');
    if (listProfErr) throw listProfErr;

    const existingStudent = currentProfiles?.find((p) => p.role_code === 'student');
    const existingProfessor = currentProfiles?.find((p) => p.role_code === 'professor');

    const studentEmail = ROLE_ACCOUNTS.student.email;
    let studentPassword = process.env.PROVISION_STUDENT_PASSWORD || '';
    if (existingStudent) {
      await ensureRoleAccount(admin, {
        roleCode: 'student',
        username: ROLE_ACCOUNTS.student.username,
        email: studentEmail,
        fullName: 'Yamini',
        password: studentPassword,
        academicTitle: ROLE_ACCOUNTS.student.academicTitle,
      });
    } else {
      const studentName = await askRequired(
        rl,
        'Student Full Name',
        process.env.PROVISION_STUDENT_NAME || 'Yamini'
      );
      studentPassword =
        studentPassword || (await askPassword(rl, 'Password for student username "yamini"'));
      await ensureRoleAccount(admin, {
        roleCode: 'student',
        username: ROLE_ACCOUNTS.student.username,
        email: studentEmail,
        fullName: studentName,
        password: studentPassword,
        academicTitle: ROLE_ACCOUNTS.student.academicTitle,
      });
    }

    const professorEmail = ROLE_ACCOUNTS.professor.email;
    let professorPassword = process.env.PROVISION_PROFESSOR_PASSWORD || '';
    if (existingProfessor) {
      await ensureRoleAccount(admin, {
        roleCode: 'professor',
        username: ROLE_ACCOUNTS.professor.username,
        email: professorEmail,
        fullName: 'Professor',
        password: professorPassword,
        academicTitle: ROLE_ACCOUNTS.professor.academicTitle,
      });
    } else {
      const professorName = await askRequired(
        rl,
        'Professor Full Name',
        process.env.PROVISION_PROFESSOR_NAME || 'Professor'
      );
      professorPassword =
        professorPassword ||
        (await askPassword(rl, 'Password for professor username "professor"'));
      await ensureRoleAccount(admin, {
        roleCode: 'professor',
        username: ROLE_ACCOUNTS.professor.username,
        email: professorEmail,
        fullName: professorName,
        password: professorPassword,
        academicTitle: ROLE_ACCOUNTS.professor.academicTitle,
      });
    }

    await runLiveVerification({ supabaseUrl, anonKey, serviceRoleKey });
    await verifyRoleLogins({
      supabaseUrl,
      anonKey,
      studentEmail,
      studentPassword,
      professorEmail,
      professorPassword,
    });

    console.log('\n=================================================');
    console.log('✓ Psychology Skill Tracker setup is 100% READY!');
    console.log('  Start the app with: npm.cmd run dev');
    console.log('=================================================\n');
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error('\nSetup failed:', err.message || err);
  process.exit(1);
});
