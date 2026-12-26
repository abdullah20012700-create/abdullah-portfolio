#!/usr/bin/env node
/**
 * Interactive local setup for the hidden owner Admin Control Panel.
 * Generates random ADMIN_ROUTE_SLUG, SESSION_SECRET, and bcrypt password hash
 * and writes them strictly into local .env.local (never committed to Git).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import bcrypt from "bcryptjs";

const rootDir = process.cwd();
const envExamplePath = path.join(rootDir, ".env.example");
const envLocalPath = path.join(rootDir, ".env.local");

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function upsertEnvValue(content, key, value) {
  const line = `${key}=${value}`;
  const regex = new RegExp(`^${key}=.*$`, "m");
  if (regex.test(content)) {
    return content.replace(regex, line);
  }
  const suffix = content.endsWith("\n") ? "" : "\n";
  return `${content}${suffix}${line}\n`;
}

console.log("\n========================================================");
console.log("  Portfolio Owner Admin Panel - One-Time Local Setup");
console.log("========================================================\n");

const password = (await ask("Choose your Admin password (min 12 chars): ")).trim();
if (password.length < 12) {
  console.error("\nError: Password must be at least 12 characters. Please try again.\n");
  process.exit(1);
}

const confirm = (await ask("Confirm your Admin password: ")).trim();
if (password !== confirm) {
  console.error("\nError: Passwords do not match. Please try again.\n");
  process.exit(1);
}

console.log("\nGenerating bcrypt hash (cost 12) and random secrets...");
const slug = `admin-${crypto.randomBytes(12).toString("hex")}`;
const sessionSecret = crypto.randomBytes(32).toString("hex");
const passwordHash = await bcrypt.hash(password, 12);

let envContent = "";
if (fs.existsSync(envLocalPath)) {
  envContent = fs.readFileSync(envLocalPath, "utf8");
} else if (fs.existsSync(envExamplePath)) {
  envContent = fs.readFileSync(envExamplePath, "utf8");
}

envContent = upsertEnvValue(envContent, "ADMIN_ROUTE_SLUG", slug);
envContent = upsertEnvValue(envContent, "SESSION_SECRET", sessionSecret);
envContent = upsertEnvValue(envContent, "ADMIN_PASSWORD_HASH", passwordHash);
envContent = upsertEnvValue(envContent, "ALLOW_FILE_STORAGE", "true");

fs.writeFileSync(envLocalPath, envContent, "utf8");

console.log("\nDone! Your private Admin Control Panel is configured in .env.local.");
console.log("Next time, just double-click: open-admin-panel.bat");
console.log("(Restart the running dev server if it was already open.)\n");
