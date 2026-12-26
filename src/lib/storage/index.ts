import { isEmailNotificationConfigured, sendContactNotificationEmail } from "../email";
import {
  ContactMessageInput,
  ContactMessageRecord,
  PortfolioData,
  PortfolioSettingsUpdate,
  ProjectItem,
} from "../types";
import {
  appendContactMessageToFileStore,
  deleteContactMessageFromFileStore,
  readContactMessagesFromFileStore,
  readFromFileStore,
  writeToFileStore,
} from "./file-store";
import {
  deleteContactMessageInSupabase,
  deleteProjectInSupabase,
  insertContactMessageInSupabase,
  isSupabaseConfigured,
  listContactMessagesFromSupabase,
  readFromSupabase,
  updateSettingsInSupabase,
  upsertProjectInSupabase,
} from "./supabase-store";

export type StorageMode = "supabase" | "local-json";

export function getStorageMode(): StorageMode {
  return isSupabaseConfigured() ? "supabase" : "local-json";
}

export function isContactDeliveryAvailable(): boolean {
  if (isSupabaseConfigured() || isEmailNotificationConfigured()) {
    return true;
  }
  return process.env.NODE_ENV !== "production" && process.env.ALLOW_FILE_STORAGE === "true";
}

export async function getPortfolioData(): Promise<PortfolioData> {
  if (isSupabaseConfigured()) {
    return readFromSupabase();
  }
  return readFromFileStore();
}

export async function savePortfolioSettings(
  settings: PortfolioSettingsUpdate
): Promise<PortfolioData> {
  if (isSupabaseConfigured()) {
    return updateSettingsInSupabase(settings);
  }
  const current = await readFromFileStore();
  return writeToFileStore({
    ...current,
    profile: settings.profile,
    education: settings.education,
    skills: settings.skills,
    social: settings.social,
    updatedAt: new Date().toISOString(),
  });
}

export async function saveProject(project: ProjectItem): Promise<ProjectItem> {
  if (isSupabaseConfigured()) {
    return upsertProjectInSupabase(project);
  }
  const current = await readFromFileStore();
  const exists = current.projects.some((p) => p.id === project.id);
  const nextProjects = exists
    ? current.projects.map((p) => (p.id === project.id ? project : p))
    : [...current.projects, project];

  nextProjects.sort((a, b) => a.order - b.order);

  await writeToFileStore({
    ...current,
    projects: nextProjects,
    updatedAt: new Date().toISOString(),
  });

  return project;
}

export async function removeProject(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    return deleteProjectInSupabase(id);
  }
  const current = await readFromFileStore();
  const nextProjects = current.projects.filter((p) => p.id !== id);
  if (nextProjects.length === current.projects.length) {
    return false;
  }
  await writeToFileStore({
    ...current,
    projects: nextProjects,
    updatedAt: new Date().toISOString(),
  });
  return true;
}

export async function persistContactMessage(
  input: Omit<ContactMessageInput, "website" | "turnstileToken">,
  requestId = "contact"
): Promise<void> {
  const hasSupabase = isSupabaseConfigured();
  const hasEmail = isEmailNotificationConfigured();
  let delivered = false;

  if (hasSupabase) {
    await insertContactMessageInSupabase(input);
    delivered = true;
  }

  if (hasEmail) {
    const portfolio = await getPortfolioData().catch(() => null);
    const fallbackRecipient = portfolio?.social.email ?? "";
    const emailSent = await sendContactNotificationEmail(
      input,
      fallbackRecipient,
      requestId
    ).catch(() => false);
    if (emailSent) {
      delivered = true;
    } else if (!hasSupabase && process.env.NODE_ENV === "production") {
      throw new Error("CONTACT_EMAIL_DELIVERY_FAILED");
    }
  }

  if (!hasSupabase && process.env.NODE_ENV !== "production" && process.env.ALLOW_FILE_STORAGE === "true") {
    await appendContactMessageToFileStore(input);
    delivered = true;
  }

  if (!delivered) {
    throw new Error("CONTACT_DELIVERY_UNCONFIGURED");
  }
}

export async function getContactMessages(): Promise<ContactMessageRecord[]> {
  if (isSupabaseConfigured()) {
    return listContactMessagesFromSupabase();
  }
  if (process.env.NODE_ENV !== "production") {
    return readContactMessagesFromFileStore();
  }
  return [];
}

export async function removeContactMessage(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    return deleteContactMessageInSupabase(id);
  }
  if (process.env.NODE_ENV !== "production") {
    return deleteContactMessageFromFileStore(id);
  }
  return false;
}
