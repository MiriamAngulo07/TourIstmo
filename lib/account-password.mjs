import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const options = { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 };

export function normalizeEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const digest = await derive(password, salt, 64, options);
  return `${salt}:${digest.toString("hex")}`;
}

export async function verifyPassword(password, storedHash) {
  const [salt, hash] = (storedHash ?? "").split(":");
  const valid = /^[\da-f]{32}$/.test(salt) && /^[\da-f]{128}$/.test(hash ?? "");
  const digest = await derive(password, valid ? salt : "0".repeat(32), 64, options);
  return timingSafeEqual(digest, Buffer.from(valid ? hash : "0".repeat(128), "hex")) && valid;
}
