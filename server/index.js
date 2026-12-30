
import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import {
  connectDB,
  getDatabaseStatus,
  getCachedAnalysis,
  getLatestSavedAnalysis,
  saveAnalysis,
  saveDiagramsForCommit,
  createVivaSession,
  getPreviousVivaQuestionsForRepo,
  getVivaSession,
  updateVivaAnswers,
  completeVivaSession,
  createImprovementPlan,
  getImprovementPlan,
  updateImprovementPlan,
  updateImprovementDisputes,
  upsertGitHubUser,
  upsertUserProject,
  getUserProfileData,
  deleteUserProject,
  createDailyPlanWithTasks,
  getPlannerDataForUser,
  updateDailyTask,
  deleteDailyTask,
  upsertReminderSettings,
  getUsersDueForEveningReminder,
  recordReminderSent,
} from './db.js';
import {
  SESSION_COOKIE_NAME,
  OAUTH_STATE_COOKIE,
  parseCookies,
  signSessionToken,
  attachUser,
  requireAuth,
} from './services/authService.js';
import {
  getDatePartsIST,
  scheduleTasksOnFreeDays,
  suggestRescheduleDate,
  computeHeatmapAndStreak,
  generateSmallTasksFromImprovement,
} from './services/plannerService.js';
import { isSmtpConfigured, sendEveningReminderEmail } from './services/emailService.js';
import {
  AppError,
  parseGitHubUrl,
  fetchRepoMetadataAndTree,
  fetchSelectedFileContents,
  summarizeSkipped,
} from './services/githubService.js';
import { analyzeRepoWithGemini } from './services/geminiService.js';
import {
  generateVivaQuestions,
  gradeVivaAnswer,
  buildFinalReport,
} from './services/vivaService.js';
import { generateImprovements } from './services/improvementService.js';
import { generateDiagrams } from './services/diagramService.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(attachUser);

function getClientUrl() {
  return (process.env.CLIENT_URL?.trim() || 'http://localhost:5173').replace(/\/$/, '');
}

function getServerUrl() {
  return (process.env.SERVER_URL?.trim() || `http://localhost:${PORT}`).replace(/\/$/, '');
}

function getCookieOptions(maxAgeMs) {
  const isHttps = getServerUrl().startsWith('https://');
  return {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    path: '/',
    ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
  };
}

function assertRowOwnership(row, req) {
  if (row.user_id !== null && row.user_id !== undefined) {
    if (!req.user || req.user.id !== row.user_id) {
      throw new AppError('You do not have permission to access this resource.', 403);
    }
  }
}

app.get('/api/health', (_req, res) => {
  const db = getDatabaseStatus();

  res.json({
    ok: true,
    service: 'impactos-server',
    database: db.state,
    databaseError: db.error,
    aiConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
    aiModel: process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-20b',
    githubAuthConfigured: Boolean(
      process.env.GITHUB_CLIENT_ID?.trim() && process.env.GITHUB_CLIENT_SECRET?.trim()
    ),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.user) {
    return res.json({ user: null });
  }
  return res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      avatarUrl: req.user.avatar_url,
    },
  });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, getCookieOptions());
  return res.json({ ok: true });
});

app.get('/api/auth/github', (_req, res) => {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return res.redirect(
      `${getClientUrl()}/?authError=${encodeURIComponent(
        'GitHub OAuth is not configured yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to server/.env.'
      )}`
    );
  }

  const state = crypto.randomBytes(16).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE, state, getCookieOptions(10 * 60 * 1000));

  const redirectUri = `${getServerUrl()}/api/auth/github/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'read:user',
    state,
  });

  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
});

app.get('/api/auth/github/callback', async (req, res) => {
  const clientUrl = getClientUrl();
  try {
    const { code, state } = req.query;
    const cookies = parseCookies(req.headers.cookie);
    const savedState = cookies[OAUTH_STATE_COOKIE];
    res.clearCookie(OAUTH_STATE_COOKIE, getCookieOptions());

    if (!code || !state || !savedState || state !== savedState) {
      return res.redirect(
        `${clientUrl}/?authError=${encodeURIComponent('GitHub login failed state check. Please try again.')}`
      );
    }

    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID?.trim(),
        client_secret: process.env.GITHUB_CLIENT_SECRET?.trim(),
        code,
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res.redirect(
        `${clientUrl}/?authError=${encodeURIComponent('GitHub did not return an access token.')}`
      );
    }

    const userRes = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Impactos-App',
      },
    });

    if (!userRes.ok) {
      return res.redirect(
        `${clientUrl}/?authError=${encodeURIComponent('Could not fetch your GitHub profile.')}`
      );
    }

    const ghUser = await userRes.json();
    const user = await upsertGitHubUser({
      githubId: ghUser.id,
      username: ghUser.login,
      avatarUrl: ghUser.avatar_url,
      accessToken: tokenData.access_token,
    });

    const sessionToken = signSessionToken(user.id);
    res.cookie(SESSION_COOKIE_NAME, sessionToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));

    return res.redirect(`${clientUrl}/#token=${encodeURIComponent(sessionToken)}`);
  } catch (error) {
    console.error('[auth/github/callback] Error:', error);
    return res.redirect(
      `${clientUrl}/?authError=${encodeURIComponent('Unexpected error during GitHub sign-in.')}`
    );
  }
});

app.get('/api/github/my-repos', requireAuth, async (req, res) => {
  try {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Impactos-App',
    };
    if (req.user.access_token) {
      headers.Authorization = `Bearer ${req.user.access_token}`;
    }

    let ghRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(
        req.user.username
      )}/repos?type=owner&sort=updated&per_page=25`,
      { headers }
    );

    if (ghRes.status === 401 && headers.Authorization) {
      delete headers.Authorization;
      ghRes = await fetch(
        `https://api.github.com/users/${encodeURIComponent(
          req.user.username
        )}/repos?type=owner&sort=updated&per_page=25`,
        { headers }
      );
    }

    if (!ghRes.ok) {
      throw new AppError(`Could not load your public GitHub repositories (${ghRes.status}).`, 502);
    }

    const repos = await ghRes.json();
    const publicRepos = (Array.isArray(repos) ? repos : [])
      .filter((r) => !r.private)
      .map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        url: r.html_url,
        description: r.description || '',
        language: r.language || '',
        updatedAt: r.updated_at,
      }));

    return res.json({ repos: publicRepos });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[analyze] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[github/my-repos] Error:', error);
    return res.status(500).json({ error: 'Could not load your GitHub repositories.' });
  }
});

app.get('/api/profile', requireAuth, async (req, res) => {
  try {
    const profile = await getUserProfileData(req.user.id);
    return res.json(profile);
  } catch (error) {
    console.error('[profile] Error:', error);
    return res.status(500).json({ error: 'Could not load your profile data.' });
  }
});

app.delete('/api/profile/projects/:id', requireAuth, async (req, res) => {
  try {
    const projectId = Number(req.params.id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      throw new AppError('Invalid project ID.', 400);
    }

    const deleted = await deleteUserProject(projectId, req.user.id);
    if (!deleted) {
      throw new AppError('Project not found.', 404);
    }

    return res.json({ ok: true, deleted });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[analyze] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[profile/delete] Error:', error);
    return res.status(500).json({ error: 'Could not delete project.' });
  }
});

app.get('/api/projects/:owner/:repo/saved', async (req, res) => {
  try {
    const { owner, repo } = req.params;
    const { commitSha } = req.query;

    const saved = commitSha
      ? await getCachedAnalysis(owner, repo, String(commitSha))
      : await getLatestSavedAnalysis(owner, repo);

    if (!saved) {
      return res.status(404).json({ error: 'No saved analysis found for this repository yet.' });
    }

    return res.json({
      cached: true,
      repoUrl: saved.repo_url,
      owner: saved.owner,
      repo: saved.repo,
      defaultBranch: saved.default_branch,
      commitSha: saved.commit_sha,
      model: saved.model,
      filesAnalyzed: saved.files_analyzed,
      skipped: saved.skipped_summary,
      repoStats: saved.repo_stats,
      analysis: saved.analysis_json,
      createdAt: saved.created_at,
    });
  } catch (error) {
    console.error('[projects/saved] Error:', error);
    return res.status(500).json({ error: 'Could not load saved project analysis.' });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    const { url } = req.body || {};
    const { owner, repo, canonicalUrl } = parseGitHubUrl(url);

    const repoInfo = await fetchRepoMetadataAndTree(owner, repo, req.user?.access_token);

    const cached = await getCachedAnalysis(owner, repo, repoInfo.commitSha);
    if (cached && cached.analysis_json?.laymanThesis && cached.repo_stats) {
      if (req.user) {
        await upsertUserProject({
          userId: req.user.id,
          owner: cached.owner,
          repo: cached.repo,
          repoUrl: cached.repo_url,
          defaultBranch: cached.default_branch,
          commitSha: cached.commit_sha,
        });
      }
      return res.json({
        cached: true,
        repoUrl: cached.repo_url,
        owner: cached.owner,
        repo: cached.repo,
        defaultBranch: cached.default_branch,
        commitSha: cached.commit_sha,
        model: cached.model,
        filesAnalyzed: cached.files_analyzed,
        skipped: cached.skipped_summary,
        repoStats: cached.repo_stats,
        analysis: cached.analysis_json,
        createdAt: cached.created_at,
      });
    }

    const files = await fetchSelectedFileContents(
      owner,
      repo,
      repoInfo.commitSha,
      repoInfo.selectedFiles
    );

    if (files.length === 0) {
      throw new AppError('Could not download any readable text files from this repository.', 502);
    }

    const { analysis, model } = await analyzeRepoWithGemini({
      owner,
      repo,
      files,
      allPaths: repoInfo.allPaths,
    });

    const filesAnalyzed = files.map((f) => ({ path: f.path, size: f.size }));
    const skippedSummary = summarizeSkipped(repoInfo.skipped);

    await saveAnalysis({
      repoUrl: canonicalUrl,
      owner,
      repo,
      defaultBranch: repoInfo.defaultBranch,
      commitSha: repoInfo.commitSha,
      analysis,
      filesAnalyzed,
      skippedSummary,
      repoStats: repoInfo.repoStats,
      filesCache: files,
      model,
    });

    if (req.user) {
      await upsertUserProject({
        userId: req.user.id,
        owner,
        repo,
        repoUrl: canonicalUrl,
        defaultBranch: repoInfo.defaultBranch,
        commitSha: repoInfo.commitSha,
      });
    }

    return res.json({
      cached: false,
      repoUrl: canonicalUrl,
      owner,
      repo,
      defaultBranch: repoInfo.defaultBranch,
      commitSha: repoInfo.commitSha,
      model,
      filesAnalyzed,
      skipped: skippedSummary,
      repoStats: repoInfo.repoStats,
      analysis,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[viva/start] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[analyze] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while analyzing repository.' });
  }
});

app.post('/api/diagrams/generate', async (req, res) => {
  try {
    const { owner, repo, commitSha, regenerate = false } = req.body || {};
    if (!owner || !repo || !commitSha) {
      throw new AppError('owner, repo, and commitSha are required to generate diagrams.', 400);
    }

    const saved = await getCachedAnalysis(owner, repo, commitSha);
    if (!saved) {
      throw new AppError(
        'No saved analysis found for this commit. Please analyze the repository first.',
        404
      );
    }

    const skipped = saved.skipped_summary || {};
    const isLargeRepo = Boolean(
      skipped.truncatedTree || (skipped.overFileLimit && skipped.overFileLimit.count > 0)
    );

    if (saved.diagrams_json && !regenerate) {
      return res.json({
        cached: true,
        owner: saved.owner,
        repo: saved.repo,
        commitSha: saved.commit_sha,
        isLargeRepo,
        ...saved.diagrams_json,
      });
    }

    let files = Array.isArray(saved.files_cache) ? saved.files_cache : null;
    if (!files || files.length === 0) {
      const paths = (saved.files_analyzed || []).map((f) => ({ path: f.path, size: f.size }));
      files = await fetchSelectedFileContents(saved.owner, saved.repo, saved.commit_sha, paths);
    }

    const allPaths = [
      ...new Set([
        ...(saved.files_analyzed || []).map((f) => f.path),
        ...(files || []).map((f) => f.path),
      ]),
    ];

    const diagrams = await generateDiagrams({
      owner: saved.owner,
      repo: saved.repo,
      files,
      allPaths,
    });

    await saveDiagramsForCommit(saved.owner, saved.repo, saved.commit_sha, diagrams);

    return res.json({
      cached: false,
      owner: saved.owner,
      repo: saved.repo,
      commitSha: saved.commit_sha,
      isLargeRepo,
      ...diagrams,
    });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[diagrams] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[diagrams] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while generating diagrams.' });
  }
});

app.post('/api/viva/start', async (req, res) => {
  try {
    const { owner, repo, commitSha } = req.body || {};
    if (!owner || !repo || !commitSha) {
      throw new AppError('owner, repo, and commitSha are required to start a viva.', 400);
    }

    const saved = await getCachedAnalysis(owner, repo, commitSha);
    if (!saved) {
      throw new AppError(
        'No saved analysis found for this commit. Please analyze the repository first.',
        404
      );
    }

    const previousQuestions = await getPreviousVivaQuestionsForRepo(
      saved.owner,
      saved.repo,
      req.user?.id || null
    );

    const questions = await generateVivaQuestions({
      owner: saved.owner,
      repo: saved.repo,
      commitSha: saved.commit_sha,
      analysis: saved.analysis_json,
      filesAnalyzed: saved.files_analyzed,
      previousQuestions,
    });

    const session = await createVivaSession({
      owner: saved.owner,
      repo: saved.repo,
      commitSha: saved.commit_sha,
      questions,
      userId: req.user?.id || null,
    });

    return res.json({ session });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[viva/start] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[viva/start] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while starting viva.' });
  }
});

app.post('/api/viva/:id/answer', async (req, res) => {
  try {
    const sessionId = Number(req.params.id);
    const { questionId, answer, isFollowUp = false } = req.body || {};

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      throw new AppError('Invalid viva session ID.', 400);
    }

    const session = await getVivaSession(sessionId);
    if (!session) {
      throw new AppError('Viva session not found.', 404);
    }
    assertRowOwnership(session, req);

    const questionObj = (session.questions || []).find((q) => q.id === Number(questionId));
    if (!questionObj) {
      throw new AppError('Question not found in this viva session.', 404);
    }

    const answers = Array.isArray(session.answers) ? [...session.answers] : [];
    const existingIdx = answers.findIndex((a) => a.questionId === questionObj.id);
    const existing = existingIdx >= 0 ? answers[existingIdx] : null;

    if (isFollowUp && (!existing || !existing.followUpQuestion)) {
      throw new AppError('No follow-up question is active for this question.', 400);
    }

    if (isFollowUp && existing.followUpAnswer) {
      throw new AppError('You have already answered the follow-up question.', 400);
    }

    const evaluation = await gradeVivaAnswer({
      questionObj,
      studentAnswer: answer,
      isFollowUp: Boolean(isFollowUp),
      priorAnswer: existing?.studentAnswer,
      priorFeedback: existing?.feedback,
    });

    if (isFollowUp) {
      answers[existingIdx] = {
        ...existing,
        followUpAnswer: answer.trim(),
        followUpMark: evaluation.mark,
        followUpFeedback: evaluation.feedback,
      };
    } else {
      const record = {
        questionId: questionObj.id,
        studentAnswer: answer.trim(),
        mark: evaluation.mark,
        feedback: evaluation.feedback,
        followUpQuestion: evaluation.followUpQuestion,
        disputed: false,
        disputeReason: null,
      };

      if (existingIdx >= 0) {
        answers[existingIdx] = record;
      } else {
        answers.push(record);
      }
    }

    const updated = await updateVivaAnswers(sessionId, answers);
    return res.json({ session: updated, evaluation });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[viva/answer] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[viva/answer] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while grading answer.' });
  }
});

app.post('/api/viva/:id/disagree', async (req, res) => {
  try {
    const sessionId = Number(req.params.id);
    const { questionId, reason } = req.body || {};

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      throw new AppError('Invalid viva session ID.', 400);
    }

    const session = await getVivaSession(sessionId);
    if (!session) {
      throw new AppError('Viva session not found.', 404);
    }
    assertRowOwnership(session, req);

    const answers = Array.isArray(session.answers) ? [...session.answers] : [];
    const idx = answers.findIndex((a) => a.questionId === Number(questionId));
    if (idx < 0) {
      throw new AppError('Answer this question first before disputing its mark.', 400);
    }

    answers[idx] = {
      ...answers[idx],
      disputed: true,
      disputeReason: typeof reason === 'string' && reason.trim() ? reason.trim() : 'Student disagreed with mark.',
      disputedAt: new Date().toISOString(),
    };

    const updated = await updateVivaAnswers(sessionId, answers);
    return res.json({ session: updated });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[viva/disagree] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[viva/disagree] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while saving disagreement.' });
  }
});

app.post('/api/viva/:id/finish', async (req, res) => {
  try {
    const sessionId = Number(req.params.id);
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      throw new AppError('Invalid viva session ID.', 400);
    }

    const session = await getVivaSession(sessionId);
    if (!session) {
      throw new AppError('Viva session not found.', 404);
    }
    assertRowOwnership(session, req);

    const report = buildFinalReport({
      questions: session.questions || [],
      answers: session.answers || [],
    });

    const updated = await completeVivaSession(sessionId, report);
    return res.json({ session: updated });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[viva/finish] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[viva/finish] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while finishing viva.' });
  }
});

app.post('/api/improvements/generate', async (req, res) => {
  try {
    const { owner, repo, commitSha, vivaSessionId = null } = req.body || {};
    if (!owner || !repo || !commitSha) {
      throw new AppError('owner, repo, and commitSha are required.', 400);
    }

    const saved = await getCachedAnalysis(owner, repo, commitSha);
    if (!saved) {
      throw new AppError(
        'No saved analysis found for this commit. Please analyze the repository first.',
        404
      );
    }

    let weakTopics = [];
    let reviseList = [];

    if (vivaSessionId) {
      const viva = await getVivaSession(Number(vivaSessionId));
      if (viva?.final_report) {
        weakTopics = viva.final_report.weakTopics || [];
        reviseList = viva.final_report.reviseList || [];
      }
    }

    const improvements = await generateImprovements({
      owner: saved.owner,
      repo: saved.repo,
      commitSha: saved.commit_sha,
      analysis: saved.analysis_json,
      weakTopics,
      reviseList,
      filesAnalyzed: saved.files_analyzed,
    });

    const plan = await createImprovementPlan({
      owner: saved.owner,
      repo: saved.repo,
      commitSha: saved.commit_sha,
      vivaSessionId: vivaSessionId ? Number(vivaSessionId) : null,
      improvements,
      userId: req.user?.id || null,
    });

    return res.json({ plan });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[viva/answer] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[improvements/generate] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while generating improvements.' });
  }
});

app.post('/api/improvements/:id/recheck', async (req, res) => {
  try {
    const planId = Number(req.params.id);
    if (!Number.isInteger(planId) || planId <= 0) {
      throw new AppError('Invalid improvement plan ID.', 400);
    }

    const plan = await getImprovementPlan(planId);
    if (!plan) {
      throw new AppError('Improvement plan not found.', 404);
    }
    assertRowOwnership(plan, req);

    const repoInfo = await fetchRepoMetadataAndTree(plan.owner, plan.repo);
    const oldCommitSha = plan.commit_sha;

    let weakTopics = [];
    let reviseList = [];
    if (plan.viva_session_id) {
      const viva = await getVivaSession(plan.viva_session_id);
      if (viva?.final_report) {
        weakTopics = viva.final_report.weakTopics || [];
        reviseList = viva.final_report.reviseList || [];
      }
    }

    const cached = await getCachedAnalysis(plan.owner, plan.repo, repoInfo.commitSha);

    const improvements = await generateImprovements({
      owner: plan.owner,
      repo: plan.repo,
      commitSha: repoInfo.commitSha,
      analysis: cached?.analysis_json || null,
      weakTopics,
      reviseList,
      filesAnalyzed: repoInfo.selectedFiles.map((f) => ({ path: f.path, size: f.size })),
      allPaths: repoInfo.allPaths,
    });

    const updated = await updateImprovementPlan(planId, {
      commitSha: repoInfo.commitSha,
      improvements,
    });

    return res.json({
      plan: updated,
      changed: oldCommitSha !== repoInfo.commitSha,
      previousCommitSha: oldCommitSha,
      latestCommitSha: repoInfo.commitSha,
    });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[viva/disagree] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[improvements/recheck] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while rechecking latest code.' });
  }
});

app.post('/api/improvements/:id/disagree', async (req, res) => {
  try {
    const planId = Number(req.params.id);
    const { itemIndex, reason } = req.body || {};

    if (!Number.isInteger(planId) || planId <= 0) {
      throw new AppError('Invalid improvement plan ID.', 400);
    }

    const plan = await getImprovementPlan(planId);
    if (!plan) {
      throw new AppError('Improvement plan not found.', 404);
    }
    assertRowOwnership(plan, req);

    const idx = Number(itemIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= (plan.improvements || []).length) {
      throw new AppError('Invalid improvement item index.', 400);
    }

    const existing = Array.isArray(plan.disputed_items) ? [...plan.disputed_items] : [];
    const filtered = existing.filter((d) => d.itemIndex !== idx);
    filtered.push({
      itemIndex: idx,
      reason: typeof reason === 'string' && reason.trim() ? reason.trim() : 'Marked as wrong by student.',
      disputedAt: new Date().toISOString(),
    });

    const updated = await updateImprovementDisputes(planId, filtered);
    return res.json({ plan: updated });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[viva/finish] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[improvements/disagree] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while saving feedback.' });
  }
});

app.get('/api/planner', requireAuth, async (req, res) => {
  try {
    const { istDate: todayIST } = getDatePartsIST();
    const { plans, tasks, reminderSettings } = await getPlannerDataForUser(req.user.id);

    const activeFreeDays = plans[0]?.free_days || [1, 2, 3, 4, 5];
    const todayTasks = tasks.filter((t) => t.scheduled_date === todayIST && t.status === 'pending');

    const missedTasks = tasks
      .filter((t) => t.scheduled_date < todayIST && t.status === 'pending')
      .map((t) => ({
        ...t,
        suggestedDate: suggestRescheduleDate({
          taskMinutes: t.estimated_minutes,
          existingTasks: tasks,
          freeDays: activeFreeDays,
          todayIST,
        }),
      }));

    const { heatmapDays, streak } = computeHeatmapAndStreak({
      tasks,
      freeDays: activeFreeDays,
      todayIST,
    });

    return res.json({
      todayIST,
      plans,
      tasks,
      todayTasks,
      missedTasks,
      heatmapDays,
      streak,
      reminderSettings,
      smtpConfigured: isSmtpConfigured(),
    });
  } catch (error) {
    console.error('[planner/get] Error:', error);
    return res.status(500).json({ error: 'Could not load your daily planner.' });
  }
});

app.post('/api/planner/create', requireAuth, async (req, res) => {
  try {
    const { owner, repo, improvement, freeDays, minutesPerDay } = req.body || {};
    if (!owner || !repo || !improvement) {
      throw new AppError('owner, repo, and improvement are required.', 400);
    }

    const validDays = Array.isArray(freeDays)
      ? freeDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      : [];
    if (validDays.length === 0) {
      throw new AppError('Please choose at least one free day of the week.', 400);
    }

    const mins = Number(minutesPerDay);
    if (!Number.isInteger(mins) || mins < 10 || mins > 240) {
      throw new AppError('Minutes per day must be between 10 and 240.', 400);
    }

    const rawTasks = await generateSmallTasksFromImprovement({
      owner,
      repo,
      improvement,
      minutesPerDay: mins,
    });

    const { istDate: todayIST } = getDatePartsIST();
    const scheduledTasks = scheduleTasksOnFreeDays({
      rawTasks,
      freeDays: validDays,
      minutesPerDay: mins,
      startDate: todayIST,
    });

    const created = await createDailyPlanWithTasks({
      userId: req.user.id,
      owner,
      repo,
      improvementTitle: improvement.problem,
      improvementFile: improvement.file,
      freeDays: validDays,
      minutesPerDay: mins,
      tasks: scheduledTasks,
    });

    return res.json(created);
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[analyze] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[planner/create] Error:', error);
    return res.status(500).json({ error: 'Could not create daily plan.' });
  }
});

app.patch('/api/planner/tasks/:id', requireAuth, async (req, res) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      throw new AppError('Invalid task ID.', 400);
    }

    const { status, scheduledDate } = req.body || {};
    if (status && status !== 'pending' && status !== 'done') {
      throw new AppError('status must be "pending" or "done".', 400);
    }
    if (scheduledDate && !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
      throw new AppError('scheduledDate must be in YYYY-MM-DD format.', 400);
    }

    const result = await updateDailyTask(taskId, req.user.id, { status, scheduledDate });
    if (result.notFound) throw new AppError('Task not found.', 404);
    if (result.forbidden) throw new AppError('You do not have permission to edit this task.', 403);

    return res.json({ task: result.task });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[analyze] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[planner/task/patch] Error:', error);
    return res.status(500).json({ error: 'Could not update task.' });
  }
});

app.delete('/api/planner/tasks/:id', requireAuth, async (req, res) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      throw new AppError('Invalid task ID.', 400);
    }

    const result = await deleteDailyTask(taskId, req.user.id);
    if (result.notFound) throw new AppError('Task not found.', 404);
    if (result.forbidden) throw new AppError('You do not have permission to delete this task.', 403);

    return res.json({ ok: true });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[analyze] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[planner/task/delete] Error:', error);
    return res.status(500).json({ error: 'Could not delete task.' });
  }
});

app.put('/api/reminders/settings', requireAuth, async (req, res) => {
  try {
    const { email, enabled, sendHourIst = 19 } = req.body || {};
    const trimmedEmail = typeof email === 'string' ? email.trim() : '';

    if (enabled && (!trimmedEmail || !trimmedEmail.includes('@'))) {
      throw new AppError('Please enter a valid email address to enable reminders.', 400);
    }

    const hour = Number(sendHourIst);
    if (!Number.isInteger(hour) || hour < 16 || hour > 22) {
      throw new AppError('Evening reminder hour must be between 16 (4 PM) and 22 (10 PM) IST.', 400);
    }

    const settings = await upsertReminderSettings(req.user.id, {
      email: trimmedEmail,
      enabled: Boolean(enabled),
      sendHourIst: hour,
    });

    return res.json({ settings });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.statusCode >= 400) {
        console.warn(`[analyze] ${error.statusCode}: ${error.message}`);
      }
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[reminders/settings] Error:', error);
    return res.status(500).json({ error: 'Could not save reminder settings.' });
  }
});

app.post('/api/reminders/run-evening', async (req, res) => {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const providedSecret = req.headers['x-cron-secret'];
    const isCronCall = Boolean(cronSecret && providedSecret === cronSecret);

    if (!isCronCall && !req.user) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    const force = Boolean(req.body?.force && req.user);
    const { istDate, hourIST } = getDatePartsIST();
    const targetUserId = isCronCall ? null : req.user.id;

    const dueUsers = await getUsersDueForEveningReminder(istDate, targetUserId);
    const results = [];

    for (const u of dueUsers) {
      if (!force && hourIST < u.send_hour_ist) {
        results.push({
          userId: u.user_id,
          status: 'skipped_before_evening_hour',
          hourIST,
          sendHourIst: u.send_hour_ist,
        });
        continue;
      }

      const sendOutcome = await sendEveningReminderEmail({
        to: u.email,
        istDate,
        pendingTasks: u.pending_tasks,
      });

      if (sendOutcome.sent) {
        await recordReminderSent(u.user_id, istDate, u.pending_tasks.length);
        results.push({ userId: u.user_id, status: 'sent', count: u.pending_tasks.length });
      } else {
        results.push({ userId: u.user_id, status: 'not_sent', reason: sendOutcome.reason });
      }
    }

    return res.json({
      istDate,
      hourIST,
      checked: dueUsers.length,
      results,
    });
  } catch (error) {
    console.error('[reminders/run-evening] Error:', error);
    return res.status(500).json({ error: 'Could not run evening reminder job.' });
  }
});

await connectDB();

app.listen(PORT, () => {
  console.log(`[server] Running on http://localhost:${PORT}`);
});
