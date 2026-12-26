import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  ContactMessageInput,
  ContactMessageRecord,
  PortfolioData,
  PortfolioSettingsUpdate,
  ProjectItem,
} from "../types";
import { getSeedPortfolio } from "./file-store";
import { portfolioDataSchema } from "../validation";

interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

interface PortfolioRow {
  id: number;
  profile: PortfolioData["profile"];
  education: PortfolioData["education"];
  skills: PortfolioData["skills"];
  social: PortfolioData["social"];
  updated_at: string;
}

interface ProjectRow {
  id: string;
  slug: string;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar: string;
  category: ProjectItem["category"];
  tech_stack: string[];
  live_url: string;
  github_url: string;
  featured: boolean;
  display_order: number;
}

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    throw new Error("Supabase environment variables are not configured.");
  }
  cachedClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedClient;
}

function mapProjectRow(row: ProjectRow): ProjectItem {
  return {
    id: row.id,
    slug: row.slug,
    title: { en: row.title_en, ar: row.title_ar },
    description: { en: row.description_en, ar: row.description_ar },
    category: row.category,
    techStack: Array.isArray(row.tech_stack) ? row.tech_stack : [],
    liveUrl: row.live_url ?? "",
    githubUrl: row.github_url ?? "",
    featured: Boolean(row.featured),
    order: row.display_order ?? 0,
  };
}

const PORTFOLIO_COLUMNS = "id, profile, education, skills, social, updated_at";
const PROJECT_COLUMNS =
  "id, slug, title_en, title_ar, description_en, description_ar, category, tech_stack, live_url, github_url, featured, display_order";

export async function readFromSupabase(): Promise<PortfolioData> {
  const supabase = getSupabaseAdmin();

  const [contentRes, projectsRes] = await Promise.all([
    supabase
      .from("portfolio_content")
      .select(PORTFOLIO_COLUMNS)
      .eq("id", 1)
      .maybeSingle<PortfolioRow>(),
    supabase
      .from("projects")
      .select(PROJECT_COLUMNS)
      .order("display_order", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  if (contentRes.error) {
    throw new Error(`Supabase read error (portfolio_content): ${contentRes.error.message}`);
  }
  if (projectsRes.error) {
    throw new Error(`Supabase read error (projects): ${projectsRes.error.message}`);
  }

  if (!contentRes.data) {
    return getSeedPortfolio();
  }

  const projects = ((projectsRes.data ?? []) as ProjectRow[]).map(mapProjectRow);

  return portfolioDataSchema.parse({
    profile: contentRes.data.profile,
    education: contentRes.data.education,
    skills: contentRes.data.skills,
    social: contentRes.data.social,
    projects,
    updatedAt: contentRes.data.updated_at,
  });
}

export async function updateSettingsInSupabase(
  settings: PortfolioSettingsUpdate
): Promise<PortfolioData> {
  const supabase = getSupabaseAdmin();

  // Atomic upsert with RETURNING avoids a redundant SELECT on portfolio_content,
  // and lets the database trigger set an authoritative updated_at timestamp.
  const [contentRes, projectsRes] = await Promise.all([
    supabase
      .from("portfolio_content")
      .upsert(
        {
          id: 1,
          profile: settings.profile,
          education: settings.education,
          skills: settings.skills,
          social: settings.social,
        },
        { onConflict: "id" }
      )
      .select(PORTFOLIO_COLUMNS)
      .single<PortfolioRow>(),
    supabase
      .from("projects")
      .select(PROJECT_COLUMNS)
      .order("display_order", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  if (contentRes.error) {
    throw new Error(`Supabase upsert error (portfolio_content): ${contentRes.error.message}`);
  }
  if (projectsRes.error) {
    throw new Error(`Supabase read error (projects): ${projectsRes.error.message}`);
  }

  const projects = ((projectsRes.data ?? []) as ProjectRow[]).map(mapProjectRow);

  return portfolioDataSchema.parse({
    profile: contentRes.data.profile,
    education: contentRes.data.education,
    skills: contentRes.data.skills,
    social: contentRes.data.social,
    projects,
    updatedAt: contentRes.data.updated_at,
  });
}

export async function upsertProjectInSupabase(project: ProjectItem): Promise<ProjectItem> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("projects")
    .upsert(
      {
        id: project.id,
        slug: project.slug,
        title_en: project.title.en,
        title_ar: project.title.ar,
        description_en: project.description.en,
        description_ar: project.description.ar,
        category: project.category,
        tech_stack: project.techStack,
        live_url: project.liveUrl,
        github_url: project.githubUrl,
        featured: project.featured,
        display_order: project.order,
      },
      { onConflict: "id" }
    )
    .select(PROJECT_COLUMNS)
    .single<ProjectRow>();

  if (error) {
    throw new Error(`Supabase upsert error (projects): ${error.message}`);
  }
  return mapProjectRow(data);
}

export async function deleteProjectInSupabase(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    throw new Error(`Supabase delete error (projects): ${error.message}`);
  }
  return Array.isArray(data) && data.length > 0;
}

export async function insertContactMessageInSupabase(
  input: Omit<ContactMessageInput, "website" | "turnstileToken">
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("contact_messages").insert({
    name: input.name,
    email: input.email,
    subject: input.subject,
    message: input.message,
  });

  if (error) {
    throw new Error(`Supabase insert error (contact_messages): ${error.message}`);
  }
}

export async function listContactMessagesFromSupabase(
  limit = 50
): Promise<ContactMessageRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("contact_messages")
    .select("id, name, email, subject, message, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Supabase read error (contact_messages): ${error.message}`);
  }

  return ((data ?? []) as ContactMessageRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    createdAt: row.created_at,
  }));
}

export async function deleteContactMessageInSupabase(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("contact_messages")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    throw new Error(`Supabase delete error (contact_messages): ${error.message}`);
  }
  return Array.isArray(data) && data.length > 0;
}
