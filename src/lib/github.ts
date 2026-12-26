import { ProjectCategory, ProjectItem } from "./types";
import { isSafeHttpOrRelativeUrl, sanitizePlainText } from "./validation";

interface GitHubRepo {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  fork: boolean;
  archived: boolean;
  private?: boolean;
  stargazers_count?: number;
  updated_at?: string;
}

const KNOWN_ACRONYMS = new Set([
  "api",
  "apis",
  "cms",
  "cli",
  "css",
  "html",
  "sql",
  "jwt",
  "ui",
  "ux",
  "ai",
  "ml",
  "ts",
  "js",
  "db",
]);

export function extractGitHubUsername(githubUrl: string): string | null {
  if (!githubUrl?.trim()) return null;
  try {
    const parsed = new URL(githubUrl.trim());
    if (parsed.hostname.replace(/^www\./, "") !== "github.com") return null;
    const segments = parsed.pathname.split("/").filter(Boolean);
    const candidate = segments[0]?.trim();
    if (!candidate || !/^[a-zA-Z0-9-]{1,39}$/.test(candidate)) return null;
    return candidate;
  } catch {
    return null;
  }
}

function formatRepoTitle(name: string): string {
  return name
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (KNOWN_ACRONYMS.has(lower)) return lower.toUpperCase();
      if (lower === "nextjs") return "Next.js";
      if (lower === "nodejs") return "Node.js";
      if (lower === "express") return "Express.js";
      if (lower === "typescript") return "TypeScript";
      if (lower === "javascript") return "JavaScript";
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function inferCategory(repo: GitHubRepo): ProjectCategory {
  const haystack = [
    repo.name,
    repo.description ?? "",
    repo.language ?? "",
    ...(repo.topics ?? []),
  ]
    .join(" ")
    .toLowerCase();

  if (/(docker|ci-cd|cicd|github-actions|devops|terraform|k8s|kubernetes|nginx)/.test(haystack)) {
    return "devops";
  }
  if (/(fullstack|full-stack|next\.?js|nextjs|portfolio|ecommerce|dashboard|saas|mern|pern)/.test(haystack)) {
    return "fullstack";
  }
  if (/(graphql|rest-?api|openapi|swagger|webhook|\bapi\b)/.test(haystack)) {
    return "api";
  }
  return "backend";
}

function buildTechStack(repo: GitHubRepo): string[] {
  const raw = new Map<string, string>();
  if (repo.language) {
    raw.set(repo.language.toLowerCase(), repo.language);
  }
  for (const topic of repo.topics ?? []) {
    const clean = sanitizePlainText(topic);
    if (!clean || clean.length > 28) continue;
    const key = clean.toLowerCase();
    if (!raw.has(key)) {
      raw.set(key, formatRepoTitle(clean));
    }
  }
  if (raw.size === 0) {
    raw.set("github", "GitHub");
  }
  return Array.from(raw.values()).slice(0, 6);
}

function normalizeGitHubUrl(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, "").replace(/\.git$/, "");
}

function toSafeSlug(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return cleaned.length >= 2 ? cleaned : `repo-${cleaned || "item"}`;
}

/**
 * Fetches public non-fork GitHub repos for the configured profile and maps them
 * to portfolio ProjectItems. Gracefully returns [] on timeout or rate limits.
 */
export async function fetchGitHubProjects(
  githubProfileUrl: string,
  startingOrder = 10
): Promise<ProjectItem[]> {
  const username = extractGitHubUsername(githubProfileUrl);
  if (!username) return [];

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "abdullah-portfolio-sync",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12&type=owner`,
      {
        headers,
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(4500),
      }
    );

    if (!response.ok) return [];
    const data = (await response.json()) as unknown;
    if (!Array.isArray(data)) return [];

    return (data as GitHubRepo[])
      .filter(
        (repo) =>
          repo &&
          !repo.fork &&
          !repo.archived &&
          !repo.private &&
          typeof repo.name === "string" &&
          typeof repo.html_url === "string" &&
          repo.name.toLowerCase() !== username.toLowerCase()
      )
      .map((repo, index): ProjectItem => {
        const title = sanitizePlainText(formatRepoTitle(repo.name)) || repo.name;
        const rawDesc = repo.description ? sanitizePlainText(repo.description) : "";
        const safeLive =
          repo.homepage && isSafeHttpOrRelativeUrl(repo.homepage, false)
            ? repo.homepage.trim()
            : "";
        const safeGithub = isSafeHttpOrRelativeUrl(repo.html_url, false)
          ? repo.html_url.trim()
          : "";

        return {
          id: `gh-${repo.id}`,
          slug: toSafeSlug(repo.name),
          title: {
            en: title,
            ar: title,
          },
          description: {
            en: rawDesc || `Open-source repository published on GitHub (${repo.name}).`,
            ar: rawDesc || `مشروع مفتوح المصدر منشور تلقائياً من GitHub (${repo.name}).`,
          },
          category: inferCategory(repo),
          techStack: buildTechStack(repo),
          liveUrl: safeLive,
          githubUrl: safeGithub,
          featured: Boolean(repo.stargazers_count && repo.stargazers_count >= 5),
          order: startingOrder + index,
        };
      });
  } catch {
    return [];
  }
}

/**
 * Merges manual/CMS projects with auto-synced public GitHub repos, avoiding duplicates.
 * Manual projects always take precedence so custom copy & featured status are preserved.
 */
export async function mergeGitHubProjects(
  manualProjects: ProjectItem[],
  githubProfileUrl: string
): Promise<ProjectItem[]> {
  const startingOrder =
    manualProjects.reduce((max, item) => Math.max(max, item.order), 0) + 1;
  const ghProjects = await fetchGitHubProjects(githubProfileUrl, startingOrder);
  if (ghProjects.length === 0) return manualProjects;

  const existingUrls = new Set(
    manualProjects
      .map((p) => (p.githubUrl ? normalizeGitHubUrl(p.githubUrl) : ""))
      .filter(Boolean)
  );
  const existingSlugs = new Set(manualProjects.map((p) => p.slug.toLowerCase()));

  const uniqueNew = ghProjects.filter((repo) => {
    const urlKey = repo.githubUrl ? normalizeGitHubUrl(repo.githubUrl) : "";
    if (urlKey && existingUrls.has(urlKey)) return false;
    if (existingSlugs.has(repo.slug.toLowerCase())) return false;
    return true;
  });

  return [...manualProjects, ...uniqueNew].sort((a, b) => a.order - b.order);
}
