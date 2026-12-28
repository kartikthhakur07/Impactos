import 'dotenv/config';
import assert from 'node:assert/strict';
import {
  connectDB,
  getPool,
  upsertGitHubUser,
  upsertUserProject,
  createVivaSession,
  createImprovementPlan,
} from './db.js';
import { SESSION_COOKIE_NAME, signSessionToken } from './services/authService.js';

const BASE_URL = 'http://localhost:5000';

async function run() {
  const connected = await connectDB();
  assert.equal(connected, true, 'Database must be connected to run isolation test');

  const pool = getPool();

  const userA = await upsertGitHubUser({
    githubId: 'test_iso_user_a',
    username: 'iso_user_a',
    avatarUrl: null,
    accessToken: null,
  });

  const userB = await upsertGitHubUser({
    githubId: 'test_iso_user_b',
    username: 'iso_user_b',
    avatarUrl: null,
    accessToken: null,
  });

  const cookieA = `${SESSION_COOKIE_NAME}=${encodeURIComponent(signSessionToken(userA.id))}`;
  const cookieB = `${SESSION_COOKIE_NAME}=${encodeURIComponent(signSessionToken(userB.id))}`;

  let vivaId = null;
  let planId = null;

  try {
    const projectA = await upsertUserProject({
      userId: userA.id,
      owner: 'kartikthhakur07',
      repo: 'impactos',
      repoUrl: 'https://github.com/kartikthhakur07/Impactos',
      defaultBranch: 'main',
      commitSha: 'aa9de54',
    });

    const vivaA = await createVivaSession({
      owner: 'kartikthhakur07',
      repo: 'impactos',
      commitSha: 'aa9de54',
      questions: [{ id: 1, topic: 'Routing', file: 'server/index.js', question: 'Why?', codeSnippet: '' }],
      userId: userA.id,
    });
    vivaId = vivaA.id;

    const planA = await createImprovementPlan({
      owner: 'kartikthhakur07',
      repo: 'impactos',
      commitSha: 'aa9de54',
      vivaSessionId: vivaA.id,
      improvements: [{ problem: 'Test', whyItMatters: 'Test', file: 'server/index.js', steps: ['a', 'b'], resource: { id: 'x', title: 'x', url: 'https://example.com' }, resourceAction: 'Read', followUpQuestion: 'Why?' }],
      userId: userA.id,
    });
    planId = planA.id;

    // 1. User A sees their own project and viva
    const profARes = await fetch(`${BASE_URL}/api/profile`, { headers: { Cookie: cookieA } });
    assert.equal(profARes.status, 200);
    const profA = await profARes.json();
    assert.equal(profA.projects.length, 1, 'User A should see 1 project');
    assert.equal(profA.vivaHistory.length, 1, 'User A should see 1 viva');

    // 2. User B sees ZERO projects and ZERO vivas
    const profBRes = await fetch(`${BASE_URL}/api/profile`, { headers: { Cookie: cookieB } });
    assert.equal(profBRes.status, 200);
    const profB = await profBRes.json();
    assert.equal(profB.projects.length, 0, 'User B must see 0 of User A projects');
    assert.equal(profB.vivaHistory.length, 0, 'User B must see 0 of User A vivas');

    // 3. User B cannot delete User A's project
    const delBRes = await fetch(`${BASE_URL}/api/profile/projects/${projectA.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookieB },
    });
    assert.equal(delBRes.status, 404, 'User B deleting User A project must fail with 404');

    // 4. User B cannot access User A's viva session
    const vivaBRes = await fetch(`${BASE_URL}/api/viva/${vivaA.id}/finish`, {
      method: 'POST',
      headers: { Cookie: cookieB },
    });
    assert.equal(vivaBRes.status, 403, 'User B accessing User A viva must fail with 403');

    // 5. User B cannot access User A's improvement plan
    const impBRes = await fetch(`${BASE_URL}/api/improvements/${planA.id}/disagree`, {
      method: 'POST',
      headers: { Cookie: cookieB, 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemIndex: 0, reason: 'hack' }),
    });
    assert.equal(impBRes.status, 403, 'User B accessing User A improvement plan must fail with 403');

    // 6. User A CAN delete their own project
    const delARes = await fetch(`${BASE_URL}/api/profile/projects/${projectA.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert.equal(delARes.status, 200, 'User A should delete their own project');

    console.log('ALL ISOLATION TESTS PASSED');
  } finally {
    if (planId) await pool.query('DELETE FROM improvement_plans WHERE id = $1', [planId]);
    if (vivaId) await pool.query('DELETE FROM viva_sessions WHERE id = $1', [vivaId]);
    await pool.query('DELETE FROM impactos_users WHERE id IN ($1, $2)', [userA.id, userB.id]);
    await pool.end();
  }
}

run().catch((err) => {
  console.error('ISOLATION TEST FAILED:', err);
  process.exit(1);
});
