import fs from "node:fs/promises";
import path from "node:path";
import seedData from "../../../data/portfolio.seed.json";
import { ContactMessageInput, ContactMessageRecord, PortfolioData } from "../types";
import { portfolioDataSchema } from "../validation";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "portfolio.json");
const BACKUP_FILE = path.join(DATA_DIR, "portfolio.backup.json");
const MESSAGES_FILE = path.join(DATA_DIR, "contact-messages.json");

function assertFileWriteAllowed(): void {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_FILE_STORAGE !== "true"
  ) {
    throw new Error(
      "Refusing local JSON write in production without Supabase or ALLOW_FILE_STORAGE=true."
    );
  }
}

async function writeJsonAtomically(targetPath: string, data: unknown): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const baseName = path.basename(targetPath, ".json");
  const tmpPath = path.join(DATA_DIR, `${baseName}.${process.pid}.${Date.now()}.tmp`);
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmpPath, targetPath);
}

export function getSeedPortfolio(): PortfolioData {
  return portfolioDataSchema.parse(seedData);
}

export async function readFromFileStore(): Promise<PortfolioData> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    return portfolioDataSchema.parse(JSON.parse(raw));
  } catch {
    return getSeedPortfolio();
  }
}

export async function writeToFileStore(nextData: PortfolioData): Promise<PortfolioData> {
  assertFileWriteAllowed();
  const validated = portfolioDataSchema.parse({
    ...nextData,
    updatedAt: new Date().toISOString(),
  });

  await fs.mkdir(DATA_DIR, { recursive: true });

  // Keep a one-step rollback backup before replacing the live JSON file
  try {
    await fs.copyFile(DATA_FILE, BACKUP_FILE);
  } catch {
    // First write: no existing file to back up
  }

  await writeJsonAtomically(DATA_FILE, validated);
  return validated;
}

export async function readContactMessagesFromFileStore(): Promise<ContactMessageRecord[]> {
  try {
    const raw = await fs.readFile(MESSAGES_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ContactMessageRecord[]) : [];
  } catch {
    return [];
  }
}

export async function appendContactMessageToFileStore(
  input: Omit<ContactMessageInput, "website" | "turnstileToken">
): Promise<ContactMessageRecord> {
  assertFileWriteAllowed();
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to persist visitor contact PII to local disk in production.");
  }
  const existing = await readContactMessagesFromFileStore();
  const record: ContactMessageRecord = {
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name,
    email: input.email,
    subject: input.subject,
    message: input.message,
    createdAt: new Date().toISOString(),
  };
  await writeJsonAtomically(MESSAGES_FILE, [record, ...existing].slice(0, 200));
  return record;
}

export async function deleteContactMessageFromFileStore(id: string): Promise<boolean> {
  assertFileWriteAllowed();
  const existing = await readContactMessagesFromFileStore();
  const next = existing.filter((msg) => msg.id !== id);
  if (next.length === existing.length) return false;
  await writeJsonAtomically(MESSAGES_FILE, next);
  return true;
}
