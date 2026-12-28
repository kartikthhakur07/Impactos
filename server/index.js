import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB, getDatabaseStatus, getCachedAnalysis, saveAnalysis } from './db.js';
import {
  AppError,
  parseGitHubUrl,
  fetchRepoMetadataAndTree,
  fetchSelectedFileContents,
  summarizeSkipped,
} from './services/githubService.js';
import { analyzeRepoWithGemini } from './services/geminiService.js';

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

await connectDB();

app.listen(PORT, () => {
  console.log(`[server] Running on http://localhost:${PORT}`);
});
