/**
 * Applies database/schema.sql and database/seed.sql to an in-memory PostgreSQL (PGlite),
 * then executes the named queries in database/queries.sql and prints the results.
 *
 *   npm run db                      run every query
 *   npm run db -- <query_name>      run a single query
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const databaseDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'database');
const read = (file: string) => readFileSync(join(databaseDir, file), 'utf8');

interface NamedQuery {
  name: string;
  sql: string;
}

function parseNamedQueries(source: string): NamedQuery[] {
  return source
    .split(/^-- name:\s*/m)
    .slice(1)
    .map((block) => {
      const newline = block.indexOf('\n');
      return { name: block.slice(0, newline).trim(), sql: block.slice(newline + 1).trim() };
    });
}

function formatValue(value: unknown): unknown {
  if (value instanceof Date) {
    const iso = value.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso;
  }
  return value;
}

function formatRow(row: unknown): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(row as Record<string, unknown>).map(([key, value]) => [key, formatValue(value)]),
  );
}

function hasExecutableSql(sql: string): boolean {
  return sql.split('\n').some((line) => line.trim() !== '' && !line.trim().startsWith('--'));
}

async function main(): Promise<void> {
  const only = process.argv[2];
  const db = new PGlite();

  for (const file of ['schema.sql', 'seed.sql']) {
    try {
      await db.exec(read(file));
    } catch (error) {
      console.error(`Failed to apply ${file}: ${(error as Error).message}`);
      process.exitCode = 1;
      return;
    }
  }
  console.log('Schema and seed data applied.');

  const queries = parseNamedQueries(read('queries.sql')).filter((q) => !only || q.name === only);
  if (queries.length === 0) {
    console.error(only ? `No query named "${only}" in queries.sql` : 'No queries found.');
    process.exitCode = 1;
    return;
  }

  for (const query of queries) {
    console.log(`\n=== ${query.name} ===`);
    if (!hasExecutableSql(query.sql)) {
      console.log('(not written yet)');
      continue;
    }
    try {
      const results = await db.exec(query.sql);
      const rows = results.at(-1)?.rows ?? [];
      if (rows.length === 0) console.log('(0 rows)');
      else console.table(rows.map(formatRow));
    } catch (error) {
      console.log(`ERROR: ${(error as Error).message}`);
    }
  }

  await db.close();
}

void main();
