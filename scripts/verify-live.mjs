#!/usr/bin/env node
/**
 * Live Security & Database Verification Script for Psychology Skill Tracker
 *
 * Reads VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from .env.local (or env).
 * If SUPABASE_SERVICE_ROLE_KEY is also present in the shell, verifies exact
 * syllabus counts, private bucket status, and two-account profile state.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

export function loadLocalEnv(filename = '.env.local') {
  const envPath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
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

export async function verifyRoleLogins({
  supabaseUrl,
  anonKey,
  studentEmail,
  studentPassword,
  professorEmail,
  professorPassword,
}) {
  if (!studentEmail || !studentPassword || !professorEmail || !professorPassword) {
    return;
  }

  console.log('\n--- Testing Live Student & Professor Sign-In + RLS Enforcement ---');

  // 1. Student login & RLS boundary checks
  const studentClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: sAuth, error: sSignErr } = await studentClient.auth.signInWithPassword({
    email: studentEmail,
    password: studentPassword,
  });
  if (sSignErr || !sAuth.user) {
    throw new Error(`Student login test failed: ${sSignErr?.message || 'No user returned'}`);
  }
  const { data: sProf, error: sProfErr } = await studentClient
    .from('profiles')
    .select('role_code, is_active')
    .eq('id', sAuth.user.id)
    .single();
  if (sProfErr || sProf?.role_code !== 'student' || !sProf?.is_active) {
    throw new Error(`Student profile verification failed: ${sProfErr?.message || JSON.stringify(sProf)}`);
  }
  const { count: fCount, error: fErr } = await studentClient
    .from('foundations')
    .select('*', { count: 'exact', head: true });
  if (fErr || fCount !== 6) {
    throw new Error(`Student syllabus read check failed: ${fErr?.message || `count=${fCount}`}`);
  }
  const { error: roleEscErr } = await studentClient
    .from('profiles')
    .update({ role_code: 'professor' })
    .eq('id', sAuth.user.id);
  if (!roleEscErr) {
    throw new Error('SECURITY FAILURE: student was able to escalate role_code to professor!');
  }
  await studentClient.auth.signOut();
  console.log('✓ Student sign-in, syllabus read (6 foundations), and role-escalation block verified');

  // 2. Professor login & RLS boundary checks
  const profClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: pAuth, error: pSignErr } = await profClient.auth.signInWithPassword({
    email: professorEmail,
    password: professorPassword,
  });
  if (pSignErr || !pAuth.user) {
    throw new Error(`Professor login test failed: ${pSignErr?.message || 'No user returned'}`);
  }
  const { data: pProf, error: pProfErr } = await profClient
    .from('profiles')
    .select('role_code, is_active')
    .eq('id', pAuth.user.id)
    .single();
  if (pProfErr || pProf?.role_code !== 'professor' || !pProf?.is_active) {
    throw new Error(`Professor profile verification failed: ${pProfErr?.message || JSON.stringify(pProf)}`);
  }
  const { error: profWriteLogErr } = await profClient.from('daily_learning_logs').insert({
    student_id: sAuth.user.id,
    log_date: '2026-12-09',
    skill_topic: 'Unauthorized professor edit test',
  });
  if (!profWriteLogErr) {
    throw new Error('SECURITY FAILURE: professor was able to insert into daily_learning_logs!');
  }
  await profClient.auth.signOut();
  console.log('✓ Professor sign-in and read-only protection on student logs verified');
}

export async function runLiveVerification({ supabaseUrl, anonKey, serviceRoleKey }) {
  const anon = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log('\n--- Checking Anonymous (Unauthenticated) Access Controls ---');
  for (const table of [
    'profiles',
    'foundations',
    'daily_learning_logs',
    'practical_submissions',
    'future_self_letters',
  ]) {
    const { data, error } = await anon.from(table).select('*').limit(1);
    if (!error && data && data.length > 0) {
      throw new Error(`SECURITY FAILURE: anon role was able to read rows from ${table}!`);
    }
    console.log(`✓ anon blocked from reading ${table}`);
  }

  const { data: anonFiles } = await anon.storage.from('academic-evidence').list();
  if (anonFiles && anonFiles.length > 0) {
    throw new Error('SECURITY FAILURE: anon role was able to list academic-evidence storage!');
  }
  console.log('✓ anon blocked from listing private storage bucket');

  if (serviceRoleKey) {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    console.log('\n--- Checking Schema, Seed & Two-Account State ---');
    const checks = [
      ['foundations', 6],
      ['weeks', 12],
      ['sessions', 24],
      ['session_topics', 180],
      ['practical_activities', 24],
    ];
    for (const [table, expected] of checks) {
      const { count, error } = await admin.from(table).select('*', { count: 'exact', head: true });
      if (error) throw new Error(`Failed querying ${table}: ${error.message}`);
      if (count !== expected) {
        throw new Error(`Expected ${expected} rows in ${table}, found ${count}.`);
      }
      console.log(`✓ ${table}: ${count}/${expected} rows verified`);
    }

    const { data: bucket, error: bucketErr } = await admin.storage.getBucket('academic-evidence');
    if (bucketErr || !bucket) {
      throw new Error(`Private bucket "academic-evidence" not found: ${bucketErr?.message}`);
    }
    if (bucket.public !== false) {
      throw new Error('SECURITY FAILURE: academic-evidence bucket must be private (public=false)!');
    }
    console.log('✓ storage bucket "academic-evidence" confirmed private (public=false)');

    const { data: profiles, error: profErr } = await admin
      .from('profiles')
      .select('email, full_name, role_code, is_active')
      .order('role_code');
    if (profErr) throw profErr;

    const roles = (profiles ?? []).map((p) => p.role_code).sort();
    if (roles.length !== 2 || roles[0] !== 'professor' || roles[1] !== 'student') {
      throw new Error(
        `Expected exactly 1 professor and 1 student profile; found: ${JSON.stringify(roles)}`
      );
    }
    console.log('✓ strict two-account profile state verified:');
    console.table(profiles);
  } else {
    console.log(
      '\n(Tip: provide SUPABASE_SERVICE_ROLE_KEY in shell to verify table counts & bucket state too.)'
    );
  }

  console.log('\n✓ Live verification completed cleanly.');
}

// Run directly if invoked from CLI
const isDirect =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isDirect) {
  loadLocalEnv('.env.local');
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey) {
    console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local.');
    process.exit(1);
  }

  runLiveVerification({ supabaseUrl, anonKey, serviceRoleKey }).catch((err) => {
    console.error('Live verification failed:', err.message || err);
    process.exit(1);
  });
}
