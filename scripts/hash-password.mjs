#!/usr/bin/env node
/**
 * Generate a bcrypt hash (cost 12) for ADMIN_PASSWORD_HASH.
 * Usage:
 *   node scripts/hash-password.mjs "YourVeryStrongPassword!2026"
 */
import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password || password.length < 12) {
  console.error("Error: Please provide a password with at least 12 characters.");
  console.error('Usage: node scripts/hash-password.mjs "YourVeryStrongPassword!"');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
console.log("\nAdd this to your .env.local and hosting environment variables:\n");
console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
