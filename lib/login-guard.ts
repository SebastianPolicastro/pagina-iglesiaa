import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { db } from "@/lib/db";

const WINDOW_MS = 15 * 60 * 1000;
const IP_FAILURE_LIMIT = 10;
const ACCOUNT_FAILURE_LIMIT = 30;
const PAIR_FAILURE_LIMIT = 5;
const LOG_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
let lastCleanup = 0;
function digest(value: string) { return createHash("sha256").update(value).digest("hex"); }

async function keys(kind: "admin" | "lider", account: string) {
  const h = await headers();
  const ip = (h.get("x-vercel-forwarded-for") ?? h.get("x-forwarded-for") ?? "").split(",")[0].trim();
  return [
    ...(ip ? [{ key: digest(`${kind}:ip:${ip}`), limit: IP_FAILURE_LIMIT }] : []),
    { key: digest(`${kind}:account:${account}`), limit: ACCOUNT_FAILURE_LIMIT },
    ...(ip ? [{ key: digest(`${kind}:pair:${ip}:${account}`), limit: PAIR_FAILURE_LIMIT }] : []),
  ];
}

// Se hace después de responder: quien ingresa no espera la limpieza.
function cleanupOldAttempts(now: Date) {
  if (Date.now() - lastCleanup < 12 * 60 * 60 * 1000) return;
  lastCleanup = Date.now();
  const cutoff = new Date(now.getTime() - LOG_RETENTION_MS);
  after(() => Promise.all([
    db.loginFailure.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    db.loginAttempt.deleteMany({ where: { updatedAt: { lt: cutoff }, OR: [{ blockedUntil: null }, { blockedUntil: { lte: now } }] } }),
  ]).catch(error => console.error("No se pudo limpiar el registro de intentos", error)));
}

export async function loginBlocked(kind: "admin" | "lider", account: string) {
  const now = new Date();
  cleanupOldAttempts(now);
  const attemptKeys = await keys(kind, account);
  const records = await db.loginAttempt.findMany({ where: { key: { in: attemptKeys.map(({ key }) => key) } } });
  return records.some((r) => r.blockedUntil && r.blockedUntil > now);
}

export async function recordLoginFailure(kind: "admin" | "lider", account: string) {
  const now = new Date(), cutoff = new Date(now.getTime() - WINDOW_MS);
  cleanupOldAttempts(now);
  const attemptKeys = await keys(kind, account);
  for (const { key, limit } of attemptKeys) {
    const previous = await db.loginAttempt.findUnique({ where: { key } });
    if (!previous) {
      try { await db.loginAttempt.create({ data: { key, count: 1, windowStartedAt: now } }); }
      catch (error) {
        if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
          await db.loginAttempt.update({ where: { key }, data: { count: { increment: 1 } } });
        } else throw error;
      }
    } else if (previous.windowStartedAt <= cutoff) {
      const reset = await db.loginAttempt.updateMany({ where: { key, windowStartedAt: { lte: cutoff } }, data: { count: 1, windowStartedAt: now, blockedUntil: null } });
      if (!reset.count) await db.loginAttempt.update({ where: { key }, data: { count: { increment: 1 } } });
    } else {
      await db.loginAttempt.update({ where: { key }, data: { count: { increment: 1 } } });
    }
    const current = await db.loginAttempt.findUnique({ where: { key }, select: { count: true, blockedUntil: true } });
    if (current && current.count >= limit && !current.blockedUntil) await db.loginAttempt.updateMany({ where: { key, blockedUntil: null }, data: { blockedUntil: new Date(now.getTime() + WINDOW_MS) } });
  }
  await db.loginFailure.createMany({ data: attemptKeys.map(({ key }) => ({ key })) });
}

export async function clearLoginFailures(kind: "admin" | "lider", account: string) {
  const attemptKeys = await keys(kind, account);
  await db.loginAttempt.updateMany({ where: { key: { in: attemptKeys.map(({ key }) => key) } }, data: { count: 0, windowStartedAt: new Date(), blockedUntil: null } });
}
