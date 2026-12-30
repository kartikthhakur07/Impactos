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
        repo_stats JSONB,
        model TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (owner, repo, commit_sha)
      )
    `);

    await pool.query(`ALTER TABLE repo_analyses ADD COLUMN IF NOT EXISTS repo_stats JSONB`);
    await pool.query(`ALTER TABLE repo_analyses ADD COLUMN IF NOT EXISTS files_cache JSONB`);
    await pool.query(`ALTER TABLE repo_analyses ADD COLUMN IF NOT EXISTS diagrams_json JSONB`);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS impactos_users (
        id SERIAL PRIMARY KEY,
        github_id TEXT NOT NULL UNIQUE,
        username TEXT NOT NULL,
        avatar_url TEXT,
        access_token TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_projects (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES impactos_users(id) ON DELETE CASCADE,
        owner TEXT NOT NULL,
        repo TEXT NOT NULL,
        repo_url TEXT NOT NULL,
        default_branch TEXT NOT NULL,
        commit_sha TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (user_id, owner, repo)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS viva_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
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

    await pool.query(`ALTER TABLE viva_sessions ADD COLUMN IF NOT EXISTS user_id INTEGER`);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS improvement_plans (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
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

    await pool.query(`ALTER TABLE improvement_plans ADD COLUMN IF NOT EXISTS user_id INTEGER`);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS daily_plans (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
        owner TEXT NOT NULL,
        repo TEXT NOT NULL,
        improvement_title TEXT NOT NULL,
        improvement_file TEXT NOT NULL,
        free_days JSONB NOT NULL,
        minutes_per_day INTEGER NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS daily_tasks (
        id SERIAL PRIMARY KEY,
        plan_id INTEGER NOT NULL REFERENCES daily_plans(id) ON DELETE CASCADE,
        user_id INTEGER,
        title TEXT NOT NULL,
        done_when TEXT NOT NULL,
        estimated_minutes INTEGER NOT NULL,
        scheduled_date DATE NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        completed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS reminder_settings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER UNIQUE,
        email TEXT NOT NULL,
        enabled BOOLEAN NOT NULL DEFAULT TRUE,
        send_hour_ist INTEGER NOT NULL DEFAULT 19,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS reminder_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        ist_date TEXT NOT NULL,
        task_count INTEGER NOT NULL,
        sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (user_id, ist_date)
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

export function getPool() {
  return pool;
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
    `SELECT repo_url, owner, repo, default_branch, commit_sha, analysis_json, files_analyzed, skipped_summary, repo_stats, files_cache, diagrams_json, model, created_at
     FROM repo_analyses
     WHERE owner = $1 AND repo = $2 AND commit_sha = $3
     LIMIT 1`,
    [owner.toLowerCase(), repo.toLowerCase(), commitSha]
  );

  return result.rows[0] || null;
}

export async function getLatestSavedAnalysis(owner, repo) {
  if (!pool || !isConnected) return null;

  const result = await pool.query(
    `SELECT repo_url, owner, repo, default_branch, commit_sha, analysis_json, files_analyzed, skipped_summary, repo_stats, diagrams_json, model, created_at
     FROM repo_analyses
     WHERE owner = $1 AND repo = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [owner.toLowerCase(), repo.toLowerCase()]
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
  repoStats = null,
  filesCache = null,
  model,
}) {
  if (!pool || !isConnected) return false;

  await pool.query(
    `INSERT INTO repo_analyses (
       repo_url, owner, repo, default_branch, commit_sha,
       analysis_json, files_analyzed, skipped_summary, repo_stats, files_cache, model
     )
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb, $11)
     ON CONFLICT (owner, repo, commit_sha) DO UPDATE
       SET analysis_json = EXCLUDED.analysis_json,
           files_analyzed = EXCLUDED.files_analyzed,
           skipped_summary = EXCLUDED.skipped_summary,
           repo_stats = EXCLUDED.repo_stats,
           files_cache = COALESCE(EXCLUDED.files_cache, repo_analyses.files_cache),
           model = EXCLUDED.model`,
    [
      repoUrl,
      owner.toLowerCase(),
      repo.toLowerCase(),
      defaultBranch,
      commitSha,
      JSON.stringify(analysis),
      JSON.stringify(filesAnalyzed),
      JSON.stringify(skippedSummary),
      JSON.stringify(repoStats),
      filesCache ? JSON.stringify(filesCache) : null,
      model,
    ]
  );

  return true;
}

export async function saveDiagramsForCommit(owner, repo, commitSha, diagramsJson) {
  if (!pool || !isConnected) return false;

  await pool.query(
    `UPDATE repo_analyses
     SET diagrams_json = $4::jsonb
     WHERE owner = $1 AND repo = $2 AND commit_sha = $3`,
    [owner.toLowerCase(), repo.toLowerCase(), commitSha, JSON.stringify(diagramsJson)]
  );

  return true;
}

export async function createVivaSession({ owner, repo, commitSha, questions, userId = null }) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `INSERT INTO viva_sessions (user_id, owner, repo, commit_sha, questions, answers, status)
     VALUES ($1, $2, $3, $4, $5::jsonb, '[]'::jsonb, 'in_progress')
     RETURNING id, user_id, owner, repo, commit_sha, questions, answers, final_report, status, created_at, updated_at`,
    [userId, owner.toLowerCase(), repo.toLowerCase(), commitSha, JSON.stringify(questions)]
  );

  return result.rows[0];
}

export async function getPreviousVivaQuestionsForRepo(owner, repo, userId = null) {
  if (!pool || !isConnected) {
    return [];
  }

  const normalizedOwner = String(owner || '').toLowerCase();
  const normalizedRepo = String(repo || '').toLowerCase();

  const query = userId
    ? `SELECT questions FROM viva_sessions
       WHERE user_id = $1 AND owner = $2 AND repo = $3
       ORDER BY created_at DESC
       LIMIT 3`
    : `SELECT questions FROM viva_sessions
       WHERE owner = $1 AND repo = $2
       ORDER BY created_at DESC
       LIMIT 3`;

  const params = userId ? [userId, normalizedOwner, normalizedRepo] : [normalizedOwner, normalizedRepo];
  const result = await pool.query(query, params);

  const collected = [];
  for (const row of result.rows) {
    if (Array.isArray(row.questions)) {
      for (const q of row.questions) {
        if (q?.question) {
          collected.push({
            topic: q.topic || '',
            file: q.file || '',
            question: q.question,
          });
        }
      }
    }
  }

  return collected.slice(0, 15);
}

export async function getVivaSession(sessionId) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `SELECT id, user_id, owner, repo, commit_sha, questions, answers, final_report, status, created_at, updated_at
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
     RETURNING id, user_id, owner, repo, commit_sha, questions, answers, final_report, status, created_at, updated_at`,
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
     RETURNING id, user_id, owner, repo, commit_sha, questions, answers, final_report, status, created_at, updated_at`,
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
  userId = null,
}) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `INSERT INTO improvement_plans (user_id, owner, repo, commit_sha, viva_session_id, improvements, disputed_items)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, '[]'::jsonb)
     RETURNING id, user_id, owner, repo, commit_sha, viva_session_id, improvements, disputed_items, created_at, updated_at`,
    [userId, owner.toLowerCase(), repo.toLowerCase(), commitSha, vivaSessionId, JSON.stringify(improvements)]
  );

  return result.rows[0];
}

export async function getImprovementPlan(planId) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `SELECT id, user_id, owner, repo, commit_sha, viva_session_id, improvements, disputed_items, created_at, updated_at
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

export async function upsertGitHubUser({ githubId, username, avatarUrl, accessToken }) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const result = await pool.query(
    `INSERT INTO impactos_users (github_id, username, avatar_url, access_token)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (github_id) DO UPDATE
       SET username = EXCLUDED.username,
           avatar_url = EXCLUDED.avatar_url,
           access_token = EXCLUDED.access_token,
           updated_at = NOW()
     RETURNING id, github_id, username, avatar_url, created_at`,
    [String(githubId), username, avatarUrl || null, accessToken || null]
  );

  return result.rows[0];
}

export async function getUserById(userId) {
  if (!pool || !isConnected) return null;

  const result = await pool.query(
    `SELECT id, github_id, username, avatar_url, access_token, created_at
     FROM impactos_users
     WHERE id = $1
     LIMIT 1`,
    [userId]
  );

  return result.rows[0] || null;
}

export async function upsertUserProject({ userId, owner, repo, repoUrl, defaultBranch, commitSha }) {
  if (!pool || !isConnected) return null;

  const result = await pool.query(
    `INSERT INTO user_projects (user_id, owner, repo, repo_url, default_branch, commit_sha)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id, owner, repo) DO UPDATE
       SET repo_url = EXCLUDED.repo_url,
           default_branch = EXCLUDED.default_branch,
           commit_sha = EXCLUDED.commit_sha,
           updated_at = NOW()
     RETURNING id, user_id, owner, repo, repo_url, default_branch, commit_sha, created_at, updated_at`,
    [userId, owner.toLowerCase(), repo.toLowerCase(), repoUrl, defaultBranch, commitSha]
  );

  return result.rows[0];
}

export async function getUserProfileData(userId) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const projectsRes = await pool.query(
    `SELECT up.id, up.owner, up.repo, up.repo_url, up.default_branch, up.commit_sha, up.updated_at,
            ra.analysis_json
     FROM user_projects up
     LEFT JOIN repo_analyses ra
       ON ra.owner = up.owner AND ra.repo = up.repo AND ra.commit_sha = up.commit_sha
     WHERE up.user_id = $1
     ORDER BY up.updated_at DESC`,
    [userId]
  );

  const vivasRes = await pool.query(
    `SELECT id, owner, repo, commit_sha, status, final_report, created_at, updated_at
     FROM viva_sessions
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );

  const weakTopicCounts = new Map();
  for (const row of vivasRes.rows) {
    const weak = row.final_report?.weakTopics || [];
    for (const topic of weak) {
      weakTopicCounts.set(topic, (weakTopicCounts.get(topic) || 0) + 1);
    }
  }

  const weakTopics = [...weakTopicCounts.entries()]
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count);

  return {
    projects: projectsRes.rows,
    vivaHistory: vivasRes.rows,
    weakTopics,
  };
}

export async function deleteUserProject(projectId, userId) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const deleted = await pool.query(
    `DELETE FROM user_projects
     WHERE id = $1 AND user_id = $2
     RETURNING id, owner, repo`,
    [projectId, userId]
  );

  const row = deleted.rows[0];
  if (!row) return null;

  await pool.query(
    `DELETE FROM viva_sessions WHERE user_id = $1 AND owner = $2 AND repo = $3`,
    [userId, row.owner, row.repo]
  );

  await pool.query(
    `DELETE FROM improvement_plans WHERE user_id = $1 AND owner = $2 AND repo = $3`,
    [userId, row.owner, row.repo]
  );

  return row;
}

export async function createDailyPlanWithTasks({
  userId,
  owner,
  repo,
  improvementTitle,
  improvementFile,
  freeDays,
  minutesPerDay,
  tasks,
}) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const planRes = await pool.query(
    `INSERT INTO daily_plans (
       user_id, owner, repo, improvement_title, improvement_file, free_days, minutes_per_day
     )
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
     RETURNING id, user_id, owner, repo, improvement_title, improvement_file, free_days, minutes_per_day, created_at`,
    [
      userId,
      owner.toLowerCase(),
      repo.toLowerCase(),
      improvementTitle,
      improvementFile,
      JSON.stringify(freeDays),
      minutesPerDay,
    ]
  );

  const plan = planRes.rows[0];
  const createdTasks = [];

  for (const t of tasks) {
    const taskRes = await pool.query(
      `INSERT INTO daily_tasks (
         plan_id, user_id, title, done_when, estimated_minutes, scheduled_date, status
       )
       VALUES ($1, $2, $3, $4, $5, $6::date, 'pending')
       RETURNING id, plan_id, user_id, title, done_when, estimated_minutes, TO_CHAR(scheduled_date, 'YYYY-MM-DD') AS scheduled_date, status, completed_at, created_at`,
      [plan.id, userId, t.title, t.doneWhen, t.estimatedMinutes, t.scheduledDate]
    );
    createdTasks.push(taskRes.rows[0]);
  }

  return { plan, tasks: createdTasks };
}

export async function getPlannerDataForUser(userId) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const plansRes = await pool.query(
    `SELECT id, user_id, owner, repo, improvement_title, improvement_file, free_days, minutes_per_day, created_at
     FROM daily_plans
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );

  const tasksRes = await pool.query(
    `SELECT dt.id, dt.plan_id, dt.user_id, dt.title, dt.done_when, dt.estimated_minutes,
            TO_CHAR(dt.scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
            dt.status, dt.completed_at, dt.created_at,
            dp.owner, dp.repo, dp.improvement_file
     FROM daily_tasks dt
     JOIN daily_plans dp ON dp.id = dt.plan_id
     WHERE dt.user_id = $1
     ORDER BY dt.scheduled_date ASC, dt.id ASC`,
    [userId]
  );

  const settingsRes = await pool.query(
    `SELECT user_id, email, enabled, send_hour_ist, updated_at
     FROM reminder_settings
     WHERE user_id = $1
     LIMIT 1`,
    [userId]
  );

  return {
    plans: plansRes.rows,
    tasks: tasksRes.rows,
    reminderSettings: settingsRes.rows[0] || null,
  };
}

export async function updateDailyTask(taskId, userId, { status, scheduledDate }) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const existingRes = await pool.query(
    `SELECT id, user_id, status FROM daily_tasks WHERE id = $1 LIMIT 1`,
    [taskId]
  );

  const existing = existingRes.rows[0];
  if (!existing) return { notFound: true };
  if (existing.user_id !== userId) return { forbidden: true };

  const nextStatus = status || existing.status;
  const completedAtExpr =
    nextStatus === 'done'
      ? existing.status === 'done'
        ? 'completed_at'
        : 'NOW()'
      : 'NULL';

  const updated = await pool.query(
    `UPDATE daily_tasks
     SET status = $3,
         scheduled_date = COALESCE($4::date, scheduled_date),
         completed_at = ${completedAtExpr},
         updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING id, plan_id, user_id, title, done_when, estimated_minutes,
               TO_CHAR(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
               status, completed_at`,
    [taskId, userId, nextStatus, scheduledDate || null]
  );

  return { task: updated.rows[0] };
}

export async function deleteDailyTask(taskId, userId) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const existingRes = await pool.query(
    `SELECT id, user_id FROM daily_tasks WHERE id = $1 LIMIT 1`,
    [taskId]
  );
  const existing = existingRes.rows[0];
  if (!existing) return { notFound: true };
  if (existing.user_id !== userId) return { forbidden: true };

  await pool.query(`DELETE FROM daily_tasks WHERE id = $1 AND user_id = $2`, [taskId, userId]);
  return { ok: true };
}

export async function upsertReminderSettings(userId, { email, enabled, sendHourIst = 19 }) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const res = await pool.query(
    `INSERT INTO reminder_settings (user_id, email, enabled, send_hour_ist)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE
       SET email = EXCLUDED.email,
           enabled = EXCLUDED.enabled,
           send_hour_ist = EXCLUDED.send_hour_ist,
           updated_at = NOW()
     RETURNING user_id, email, enabled, send_hour_ist, updated_at`,
    [userId, email, Boolean(enabled), sendHourIst]
  );

  return res.rows[0];
}

export async function getUsersDueForEveningReminder(istDate, targetUserId = null) {
  if (!pool || !isConnected) {
    throw new Error('Database is not connected.');
  }

  const params = [istDate];
  let userFilter = '';
  if (targetUserId) {
    params.push(targetUserId);
    userFilter = `AND rs.user_id = $2`;
  }

  const res = await pool.query(
    `SELECT rs.user_id, rs.email, rs.send_hour_ist,
            json_agg(
              json_build_object(
                'id', dt.id,
                'title', dt.title,
                'doneWhen', dt.done_when,
                'estimatedMinutes', dt.estimated_minutes
              )
              ORDER BY dt.id ASC
            ) AS pending_tasks
     FROM reminder_settings rs
     JOIN daily_tasks dt
       ON dt.user_id = rs.user_id
      AND dt.status = 'pending'
      AND TO_CHAR(dt.scheduled_date, 'YYYY-MM-DD') = $1
     LEFT JOIN reminder_logs rl
       ON rl.user_id = rs.user_id
      AND rl.ist_date = $1
     WHERE rs.enabled = TRUE
       AND rl.id IS NULL
       ${userFilter}
     GROUP BY rs.user_id, rs.email, rs.send_hour_ist`,
    params
  );

  return res.rows;
}

export async function recordReminderSent(userId, istDate, taskCount) {
  if (!pool || !isConnected) return false;

  const res = await pool.query(
    `INSERT INTO reminder_logs (user_id, ist_date, task_count)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, ist_date) DO NOTHING
     RETURNING id`,
    [userId, istDate, taskCount]
  );

  return res.rows.length > 0;
}
