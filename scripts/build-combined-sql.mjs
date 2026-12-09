#!/usr/bin/env node
/**
 * Combines 001_schema.sql .. 004_seed_syllabus.sql into a single supabase/setup_all.sql
 * so fresh Supabase setup requires only one SQL run.
 */
import fs from 'node:fs';
import path from 'node:path';

const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
const outFile = path.resolve(process.cwd(), 'supabase/setup_all.sql');

const files = [
  '001_schema.sql',
  '002_rls_and_rpcs.sql',
  '003_storage.sql',
  '004_seed_syllabus.sql',
  '005_feature_enhancements.sql',
];

const parts = [
  '-- ============================================================================',
  '-- Psychology Skill Tracker - Combined Fresh-Project Setup SQL',
  '-- Generated from supabase/migrations/001..004',
  '-- Run this single file once in a fresh Supabase SQL Editor.',
  '-- ============================================================================',
  '',
];

for (const file of files) {
  const fullPath = path.join(migrationsDir, file);
  const content = fs.readFileSync(fullPath, 'utf8').trim();
  parts.push(`-- >>> BEGIN ${file} <<<`);
  parts.push(content);
  parts.push(`-- >>> END ${file} <<<\n`);
}

fs.writeFileSync(outFile, parts.join('\n'), 'utf8');
console.log(`✓ Generated ${path.relative(process.cwd(), outFile)} (${files.length} migrations bundled).`);
