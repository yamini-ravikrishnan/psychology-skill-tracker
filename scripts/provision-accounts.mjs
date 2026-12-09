#!/usr/bin/env node
/**
 * Administrator-Only Provisioning Script for Psychology Skill Tracker
 *
 * Strictly provisions the ONLY TWO authorised accounts using username-based auth:
 *   1. Student username: "yamini"     -> internal auth email "yamini@psychology.internal"
 *   2. Professor username: "professor" -> internal auth email "professor@psychology.internal"
 *
 * Security notes:
 * - Never hardcode passwords or commit service-role keys.
 * - Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment (or .env.admin).
 * - Disables public registration in the Supabase dashboard separately.
 */

import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const ROLE_ACCOUNTS = {
  student: {
    username: 'yamini',
    email: 'yamini@psychology.internal',
    defaultName: 'Yamini',
    academicTitle: 'Psychology Student',
  },
  professor: {
    username: 'professor',
    email: 'professor@psychology.internal',
    defaultName: 'Professor',
    academicTitle: 'Faculty Supervisor & Reviewer',
  },
};

function loadEnvAdmin() {
  const adminEnvPath = path.resolve(process.cwd(), '.env.admin');
  if (!fs.existsSync(adminEnvPath)) return;
  const raw = fs.readFileSync(adminEnvPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

async function promptSecret(rl, label) {
  while (true) {
    const value = (await rl.question(`${label}: `)).trim();
    if (value.length >= 10) return value;
    console.log(`! ${label} must be at least 10 characters.`);
  }
}

async function findUserByEmail(supabase, email) {
  let page = 1;
  while (true) {
    const { data: usersPage, error: listErr } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (listErr) throw listErr;
    const match = usersPage.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (usersPage.users.length < 200) break;
    page += 1;
  }
  return null;
}

async function ensureRoleAccount(supabase, { roleCode, username, email, fullName, password, academicTitle }) {
  const { data: existingProfiles, error: profErr } = await supabase
    .from('profiles')
    .select('id, email, role_code, full_name')
    .eq('role_code', roleCode);

  if (profErr) throw profErr;

  if (existingProfiles && existingProfiles.length > 0) {
    const existing = existingProfiles[0];
    if (existing.email !== email) {
      const { error: authUpdateErr } = await supabase.auth.admin.updateUserById(existing.id, {
        email,
        email_confirm: true,
        user_metadata: { full_name: existing.full_name, username, provisioned_role: roleCode },
      });
      if (authUpdateErr) throw authUpdateErr;

      const { error: profUpdateErr } = await supabase
        .from('profiles')
        .update({ email })
        .eq('id', existing.id);
      if (profUpdateErr) throw profUpdateErr;

      console.log(`✓ Migrated existing ${roleCode} account to username "${username}" (data preserved).`);
    } else {
      console.log(`✓ Account for "${username}" (${roleCode}) already exists. Skipping creation.`);
    }
    return existing;
  }

  let existingUser = await findUserByEmail(supabase, email);
  let userId = existingUser?.id;

  if (!userId) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        username,
        provisioned_role: roleCode,
      },
    });
    if (createErr) throw createErr;
    userId = created.user.id;
    console.log(`✓ Created Supabase Auth user for username "${username}" (${roleCode}).`);
  } else {
    console.log(`• Found existing Auth user for "${username}"; linking profile...`);
  }

  const { data: profile, error: insertErr } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      email,
      full_name: fullName,
      role_code: roleCode,
      academic_title: academicTitle,
      is_active: true,
    })
    .select()
    .single();

  if (insertErr) throw insertErr;

  await supabase.from('audit_events').insert({
    actor_id: null,
    actor_role: 'system',
    event_type: 'account_provisioned',
    entity_type: 'profile',
    entity_id: profile.id,
    summary: `Administrator provisioned authorised ${roleCode} account (username: ${username}).`,
  });

  console.log(`✓ Linked profile for ${roleCode} (${fullName}).`);
  return profile;
}

async function main() {
  loadEnvAdmin();

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const rl = readline.createInterface({ input, output });

  try {
    const { data: existingProfiles, error: listErr } = await supabase
      .from('profiles')
      .select('role_code');
    if (listErr) throw listErr;

    const hasStudent = existingProfiles?.some((p) => p.role_code === 'student');
    const hasProfessor = existingProfiles?.some((p) => p.role_code === 'professor');

    const studentName =
      process.env.PROVISION_STUDENT_NAME ||
      (hasStudent ? ROLE_ACCOUNTS.student.defaultName : await rl.question('Student Full Name [Yamini]: ')) ||
      ROLE_ACCOUNTS.student.defaultName;
    const studentPassword = hasStudent
      ? ''
      : process.env.PROVISION_STUDENT_PASSWORD ||
        (await promptSecret(rl, `Password for student username "${ROLE_ACCOUNTS.student.username}" (min 10 chars)`));

    const professorName =
      process.env.PROVISION_PROFESSOR_NAME ||
      (hasProfessor ? ROLE_ACCOUNTS.professor.defaultName : await rl.question('Professor Full Name [Professor]: ')) ||
      ROLE_ACCOUNTS.professor.defaultName;
    const professorPassword = hasProfessor
      ? ''
      : process.env.PROVISION_PROFESSOR_PASSWORD ||
        (await promptSecret(rl, `Password for professor username "${ROLE_ACCOUNTS.professor.username}" (min 10 chars)`));

    await ensureRoleAccount(supabase, {
      roleCode: 'student',
      username: ROLE_ACCOUNTS.student.username,
      email: ROLE_ACCOUNTS.student.email,
      fullName: studentName.trim(),
      password: studentPassword,
      academicTitle: ROLE_ACCOUNTS.student.academicTitle,
    });

    await ensureRoleAccount(supabase, {
      roleCode: 'professor',
      username: ROLE_ACCOUNTS.professor.username,
      email: ROLE_ACCOUNTS.professor.email,
      fullName: professorName.trim(),
      password: professorPassword,
      academicTitle: ROLE_ACCOUNTS.professor.academicTitle,
    });

    const { data: allProfiles, error: verifyErr } = await supabase
      .from('profiles')
      .select('full_name, role_code, is_active')
      .order('role_code');

    if (verifyErr) throw verifyErr;

    console.log('\nProvisioning verification (usernames: "yamini" & "professor"):');
    console.table(allProfiles);
    console.log('Done. Keep public signups DISABLED in Supabase Authentication settings.');
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error('Provisioning failed:', err.message || err);
  process.exit(1);
});
