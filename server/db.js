import pg from 'pg';

const { Pool } = pg;

let pool = null;
let isConnected = false;
let lastConnectionError = null;

/**
 * Connect to Supabase PostgreSQL using DATABASE_URL from server/.env
 * and ensure the repo_analyses table exists.
 */
export async function connectDB() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    isConnected = false;
    lastConnectionError = 'DATABASE_URL is not set in server/.env';
    console.warn(`[db] ${lastConnectionError}`);
    return false;
  }

  try {
    pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
    });

    await pool.query('SELECT 1');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS repo_analyses (
        id SERIAL PRIMARY KEY,
        repo_url TEXT NOT NULL,
        owner TEXT NOT NULL,
        repo TEXT NOT NULL,
        default_branch TEXT NOT NULL,
        commit_sha TEXT NOT NULL,
        analysis_json JSONB NOT NULL,
        files_analyzed JSONB NOT NULL,
        skipped_summary JSONB NOT NULL,
        model TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (owner, repo, commit_sha)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS viva_sessions (
        id SERIAL PRIMARY KEY,
        owner TEXT NOT NULL,
        repo TEXT NOT NULL,
        commit_sha TEXT NOT NULL,
        questions JSONB NOT NULL,
        answers JSONB NOT NULL DEFAULT '[]'::jsonb,
        final_report JSONB,
        status TEXT NOT NULL DEFAULT 'in_progress',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS improvement_plans (
        id SERIAL PRIMARY KEY,
        owner TEXT NOT NULL,
        repo TEXT NOT NULL,
        commit_sha TEXT NOT NULL,
        viva_session_id INTEGER,
        improvements JSONB NOT NULL,
        disputed_items JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    isConnected = true;
    lastConnectionError = null;
    console.log('[db] Connected to Supabase PostgreSQL');
    return true;
  } catch (error) {
    isConnected = false;
    lastConnectionError = error.message;
    console.error(`[db] Connection failed: ${error.message}`);
    return false;
  }
}

export function getDatabaseStatus() {
  return {
    state: isConnected ? 'connected' : 'disconnected',
    error: lastConnectionError,
  };
}

export async function getCachedAnalysis(owner, repo, commitSha) {
  if (!pool || !isConnected) return null;

  const result = await pool.query(
    `SELECT repo_url, owner, repo, default_branch, commit_sha, analysis_json, files_analyzed, skipped_summary, model, created_at
     FROM repo_analyses
     WHERE owner = $1 AND repo = $2 AND commit_sha = $3
     LIMIT 1`,
    [owner.toLowerCase(), repo.toLowerCase(), commitSha]
  );

  return result.rows[0] || null;
}

export async function saveAnalysis({
  repoUrl,
  owner,
  repo,
  defaultBranch,
  commitSha,
  analysis,
  filesAnalyzed,
  skippedSummary,
  model,
}) {
  if (!pool || !isConnected) return false;

  await pool.query(
    `INSERT INTO repo_analyses (
       repo_url, owner, repo, default_branch, commit_sha,
       analysis_json, files_analyzed, skipped_summary, model
     )
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9)
     ON CONFLICT (owner, repo, commit_sha) DO NOTHING`,
    [
      repoUrl,
      owner.toLowerCase(),
      repo.toLowerCase(),
      defaultBranch,
      commitSha,
      JSON.stringify(analysis),
      JSON.stringify(filesAnalyzed),
      JSON.stringify(skippedSummary),
      model,
    ]
  );

  return true;
}

export async function createVivaSession({ owner, repo, commitSha, questions }) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `INSERT INTO viva_sessions (owner, repo, commit_sha, questions, answers, status)
     VALUES ($1, $2, $3, $4::jsonb, '[]'::jsonb, 'in_progress')
     RETURNING id, owner, repo, commit_sha, questions, answers, final_report, status, created_at, updated_at`,
    [owner.toLowerCase(), repo.toLowerCase(), commitSha, JSON.stringify(questions)]
  );

  return result.rows[0];
}

export async function getVivaSession(sessionId) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `SELECT id, owner, repo, commit_sha, questions, answers, final_report, status, created_at, updated_at
     FROM viva_sessions
     WHERE id = $1
     LIMIT 1`,
    [sessionId]
  );

  return result.rows[0] || null;
}

export async function updateVivaAnswers(sessionId, answers) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `UPDATE viva_sessions
     SET answers = $2::jsonb, updated_at = NOW()
     WHERE id = $1
     RETURNING id, owner, repo, commit_sha, questions, answers, final_report, status, created_at, updated_at`,
    [sessionId, JSON.stringify(answers)]
  );

  return result.rows[0] || null;
}

export async function completeVivaSession(sessionId, finalReport) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `UPDATE viva_sessions
     SET final_report = $2::jsonb, status = 'completed', updated_at = NOW()
     WHERE id = $1
     RETURNING id, owner, repo, commit_sha, questions, answers, final_report, status, created_at, updated_at`,
    [sessionId, JSON.stringify(finalReport)]
  );

  return result.rows[0] || null;
}

export async function createImprovementPlan({
  owner,
  repo,
  commitSha,
  vivaSessionId = null,
  improvements,
}) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `INSERT INTO improvement_plans (owner, repo, commit_sha, viva_session_id, improvements, disputed_items)
     VALUES ($1, $2, $3, $4, $5::jsonb, '[]'::jsonb)
     RETURNING id, owner, repo, commit_sha, viva_session_id, improvements, disputed_items, created_at, updated_at`,
    [owner.toLowerCase(), repo.toLowerCase(), commitSha, vivaSessionId, JSON.stringify(improvements)]
  );

  return result.rows[0];
}

export async function getImprovementPlan(planId) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `SELECT id, owner, repo, commit_sha, viva_session_id, improvements, disputed_items, created_at, updated_at
     FROM improvement_plans
     WHERE id = $1
     LIMIT 1`,
    [planId]
  );

  return result.rows[0] || null;
}

export async function updateImprovementPlan(planId, { commitSha, improvements }) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `UPDATE improvement_plans
     SET commit_sha = $2, improvements = $3::jsonb, disputed_items = '[]'::jsonb, updated_at = NOW()
     WHERE id = $1
     RETURNING id, owner, repo, commit_sha, viva_session_id, improvements, disputed_items, created_at, updated_at`,
    [planId, commitSha, JSON.stringify(improvements)]
  );

  return result.rows[0] || null;
}

export async function updateImprovementDisputes(planId, disputedItems) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `UPDATE improvement_plans
     SET disputed_items = $2::jsonb, updated_at = NOW()
     WHERE id = $1
     RETURNING id, owner, repo, commit_sha, viva_session_id, improvements, disputed_items, created_at, updated_at`,
    [planId, JSON.stringify(disputedItems)]
  );

  return result.rows[0] || null;
}
