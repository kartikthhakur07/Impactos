import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {
  connectDB,
  getDatabaseStatus,
  getCachedAnalysis,
  saveAnalysis,
  createVivaSession,
  getVivaSession,
  updateVivaAnswers,
  completeVivaSession,
} from './db.js';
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

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  const db = getDatabaseStatus();

  res.json({
    ok: true,
    service: 'impactos-server',
    database: db.state,
    databaseError: db.error,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-flash-latest',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/analyze', async (req, res) => {
  try {
    const { url } = req.body || {};
    const { owner, repo, canonicalUrl } = parseGitHubUrl(url);

    const repoInfo = await fetchRepoMetadataAndTree(owner, repo);

    const cached = await getCachedAnalysis(owner, repo, repoInfo.commitSha);
    if (cached) {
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
      model,
    });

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
      analysis,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[analyze] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while analyzing repository.' });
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

    const questions = await generateVivaQuestions({
      owner: saved.owner,
      repo: saved.repo,
      commitSha: saved.commit_sha,
      analysis: saved.analysis_json,
      filesAnalyzed: saved.files_analyzed,
    });

    const session = await createVivaSession({
      owner: saved.owner,
      repo: saved.repo,
      commitSha: saved.commit_sha,
      questions,
    });

    return res.json({ session });
  } catch (error) {
    if (error instanceof AppError) {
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

    const report = buildFinalReport({
      questions: session.questions || [],
      answers: session.answers || [],
    });

    const updated = await completeVivaSession(sessionId, report);
    return res.json({ session: updated });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('[viva/finish] Unexpected error:', error);
    return res.status(500).json({ error: 'Unexpected server error while finishing viva.' });
  }
});

await connectDB();

app.listen(PORT, () => {
  console.log(`[server] Running on http://localhost:${PORT}`);
});
