export type Locale = "en" | "ar";

export type SkillCategory = "backend" | "frontend" | "database" | "devops";

export type ProjectCategory = "backend" | "fullstack" | "api" | "devops";

export type PortfolioSectionId =
  | "hero"
  | "education"
  | "skills"
  | "projects"
  | "contact";

export interface LocalizedText {
  en: string;
  ar: string;
}

export interface LocalizedList {
  en: string[];
  ar: string[];
}

export interface ProfileData {
  name: LocalizedText;
  roleTitle: LocalizedText;
  tagline: LocalizedText;
  bio: LocalizedText;
  location: LocalizedText;
  availability: LocalizedText;
  cvUrl: string;
  yearsExperience: string;
}

export interface EducationData {
  degree: LocalizedText;
  institution: LocalizedText;
  graduationYear: string;
  location: LocalizedText;
  highlights: LocalizedList;
}

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  level: number;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  category: ProjectCategory;
  techStack: string[];
  liveUrl: string;
  githubUrl: string;
  featured: boolean;
  order: number;
}

export interface SocialLinks {
  github: string;
  linkedin: string;
  email: string;
  whatsappNumber: string;
  whatsappMessage: LocalizedText;
}

export interface PortfolioData {
  profile: ProfileData;
  education: EducationData;
  skills: SkillItem[];
  projects: ProjectItem[];
  social: SocialLinks;
  updatedAt: string;
}

export type PortfolioSettingsUpdate = Omit<PortfolioData, "projects" | "updatedAt">;

export interface ContactMessageInput {
  name: string;
  email: string;
  subject: string;
  message: string;
  website?: string; // honeypot
  turnstileToken?: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
  requestId: string;
  details?: Record<string, string[]>;
}
