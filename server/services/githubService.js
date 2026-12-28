const MAX_FILE_BYTES = 50 * 1024; // 50 KB per file
const MAX_TOTAL_BYTES = 180 * 1024; // 180 KB total across all fetched files
const MAX_FILES_TO_ANALYZE = 20;

const IGNORED_DIRS = [
  'node_modules/',
  'dist/',
  'build/',
  'out/',
  '.next/',
  '.nuxt/',
  '.svelte-kit/',
  'coverage/',
  '.git/',
  'vendor/',
  '__pycache__/',
  '.venv/',
  'venv/',
  'target/',
];

const IGNORED_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico', '.bmp', '.tiff',
  '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar',
  '.mp4', '.mov', '.avi', '.mp3', '.wav', '.ogg',
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
  '.exe', '.dll', '.so', '.dylib', '.bin', '.pyc', '.class',
]);

const LOCK_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lockb',
  'cargo.lock',
  'poetry.lock',
  'gemfile.lock',
  'composer.lock',
]);

export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function parseGitHubUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new AppError('Please paste a GitHub repository URL.', 400);
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new AppError('That does not look like a valid URL.', 400);
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new AppError('URL must start with https://github.com/.', 400);
  }

  if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') {
    throw new AppError('Please enter a github.com repository URL.', 400);
  }

  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts.length < 2) {
    throw new AppError(
      'Include both owner and repository name (for example, https://github.com/owner/repo).',
      400
    );
  }

  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/, '');

  if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) {
    throw new AppError('The GitHub owner or repository name contains invalid characters.', 400);
  }

  return {
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}

function checkGitHubRateLimit(response) {
  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    if (remaining === '0' || response.status === 429) {
      const resetEpoch = Number(response.headers.get('x-ratelimit-reset') || 0);
      const resetHint = resetEpoch
        ? ` Try again after ${new Date(resetEpoch * 1000).toLocaleTimeString()}.`
        : ' Please wait a few minutes and try again.';
      throw new AppError(`GitHub API rate limit reached.${resetHint}`, 429);
    }
  }
}

async function githubFetchJson(url) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Impactos-App',
    },
  });

  checkGitHubRateLimit(response);
  return response;
}

function classifySkipReason(path, size) {
  const lower = path.toLowerCase();
  const fileName = lower.split('/').pop();

  if (IGNORED_DIRS.some((dir) => lower.includes(`/${dir}`) || lower.startsWith(dir))) {
    return 'ignoredFolders';
  }

  if (fileName === '.env' || (fileName.startsWith('.env.') && !fileName.endsWith('.example') && !fileName.endsWith('.template'))) {
    return 'envFiles';
  }

  if (LOCK_FILES.has(fileName)) {
    return 'lockFiles';
  }

  const dotIndex = fileName.lastIndexOf('.');
  const ext = dotIndex >= 0 ? fileName.slice(dotIndex) : '';
  if (IGNORED_EXTENSIONS.has(ext)) {
    return 'imagesOrBinary';
  }

  if (typeof size === 'number' && size > MAX_FILE_BYTES) {
    return 'tooLarge';
  }

  return null;
}

function scoreFileImportance(path) {
  const lower = path.toLowerCase();
  const fileName = lower.split('/').pop();

  if (fileName === 'readme.md') return 100;
  if (['package.json', 'pyproject.toml', 'requirements.txt', 'cargo.toml', 'go.mod'].includes(fileName)) {
    return 95;
  }
  if (/^(index|main|app|server)\.(js|jsx|ts|tsx|py|go|rs)$/.test(fileName)) return 90;
  if (lower.includes('/routes/') || lower.includes('/services/') || lower.includes('/controllers/')) {
    return 80;
  }
  if (lower.startsWith('src/') || lower.includes('/src/')) return 70;
  if (/\.(js|jsx|ts|tsx|py|go|rs|java|rb|php|sql|md)$/.test(lower)) return 60;
  return 30;
}

/**
 * Fetches repo metadata, latest commit SHA, and filtered file list from GitHub.
 */
export async function fetchRepoMetadataAndTree(owner, repo) {
  const repoRes = await githubFetchJson(`https://api.github.com/repos/${owner}/${repo}`);

  if (repoRes.status === 404) {
    throw new AppError(
      'Repository not found or it is private. Impactos only supports public GitHub repositories.',
      404
    );
  }

  if (!repoRes.ok) {
    throw new AppError(`GitHub returned an unexpected error (${repoRes.status}).`, 502);
  }

  const repoData = await repoRes.json();
  if (repoData.private) {
    throw new AppError('This repository is private. Impactos only supports public repositories.', 403);
  }

  const defaultBranch = repoData.default_branch;
  if (!defaultBranch) {
    throw new AppError('This repository is empty.', 422);
  }

  const commitRes = await githubFetchJson(
    `https://api.github.com/repos/${owner}/${repo}/commits/${encodeURIComponent(defaultBranch)}`
  );

  if (commitRes.status === 409 || commitRes.status === 404) {
    throw new AppError('This repository is empty (it has no commits yet).', 422);
  }

  if (!commitRes.ok) {
    throw new AppError(`Could not read latest commit from GitHub (${commitRes.status}).`, 502);
  }

  const commitData = await commitRes.json();
  const commitSha = commitData.sha;

  const treeRes = await githubFetchJson(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${commitSha}?recursive=1`
  );

  if (!treeRes.ok) {
    throw new AppError(`Could not read repository file tree (${treeRes.status}).`, 502);
  }

  const treeData = await treeRes.json();
  const blobs = (treeData.tree || []).filter((item) => item.type === 'blob');

  if (blobs.length === 0) {
    throw new AppError('This repository is empty (it has no files).', 422);
  }

  const skipped = {
    ignoredFolders: [],
    envFiles: [],
    lockFiles: [],
    imagesOrBinary: [],
    tooLarge: [],
    overFileLimit: [],
    truncatedTree: Boolean(treeData.truncated),
  };

  const candidates = [];
  for (const item of blobs) {
    const reason = classifySkipReason(item.path, item.size);
    if (reason) {
      skipped[reason].push(item.path);
    } else {
      candidates.push(item);
    }
  }

  if (candidates.length === 0) {
    throw new AppError(
      'No analyzable text files were found after skipping build folders, lock files, images, and oversized files.',
      422
    );
  }

  candidates.sort((a, b) => scoreFileImportance(b.path) - scoreFileImportance(a.path));

  const selected = [];
  let totalBytes = 0;

  for (const item of candidates) {
    const size = item.size || 0;
    if (selected.length >= MAX_FILES_TO_ANALYZE || totalBytes + size > MAX_TOTAL_BYTES) {
      skipped.overFileLimit.push(item.path);
      continue;
    }
    selected.push(item);
    totalBytes += size;
  }

  return {
    defaultBranch,
    commitSha,
    allPaths: blobs.map((b) => b.path),
    selectedFiles: selected,
    skipped,
    limits: {
      maxFileBytes: MAX_FILE_BYTES,
      maxTotalBytes: MAX_TOTAL_BYTES,
      maxFiles: MAX_FILES_TO_ANALYZE,
    },
  };
}

/**
 * Downloads the selected text files from raw.githubusercontent.com at the exact commit SHA.
 */
export async function fetchSelectedFileContents(owner, repo, commitSha, selectedFiles) {
  const files = await Promise.all(
    selectedFiles.map(async (item) => {
      const encodedPath = item.path
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/');

      const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${commitSha}/${encodedPath}`;
      const res = await fetch(rawUrl, {
        headers: { 'User-Agent': 'Impactos-App' },
      });

      if (!res.ok) {
        return null;
      }

      const content = await res.text();
      return {
        path: item.path,
        size: item.size || content.length,
        content,
      };
    })
  );

  return files.filter(Boolean);
}

export function summarizeSkipped(skipped) {
  return {
    ignoredFolders: { count: skipped.ignoredFolders.length, examples: skipped.ignoredFolders.slice(0, 5) },
    envFiles: { count: skipped.envFiles.length, examples: skipped.envFiles.slice(0, 5) },
    lockFiles: { count: skipped.lockFiles.length, examples: skipped.lockFiles.slice(0, 5) },
    imagesOrBinary: { count: skipped.imagesOrBinary.length, examples: skipped.imagesOrBinary.slice(0, 5) },
    tooLarge: { count: skipped.tooLarge.length, examples: skipped.tooLarge.slice(0, 5) },
    overFileLimit: { count: skipped.overFileLimit.length, examples: skipped.overFileLimit.slice(0, 5) },
    truncatedTree: skipped.truncatedTree,
  };
}
