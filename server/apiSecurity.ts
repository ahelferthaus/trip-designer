import type { VercelRequest, VercelResponse } from "@vercel/node";

const rateLimit = new Map<string, { count: number; resetAt: number }>();

function configuredOrigins(): Set<string> {
  const values = (process.env.APP_ORIGIN ?? "https://vybrtravel.com")
    .split(",")
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter(Boolean);

  for (const hostname of [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (hostname) values.push(`https://${hostname.replace(/^https?:\/\//, "").replace(/\/$/, "")}`);
  }

  if (process.env.NODE_ENV !== "production") {
    values.push("http://localhost:5173", "http://127.0.0.1:5173");
  }

  return new Set(values);
}

export function applyCors(req: VercelRequest, res: VercelResponse): boolean {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin.replace(/\/$/, "") : undefined;
  if (!origin) return true;
  if (!configuredOrigins().has(origin)) return false;

  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  return true;
}

export interface AuthenticatedUser {
  id: string;
  email?: string;
}

export async function requireUser(req: VercelRequest): Promise<AuthenticatedUser | null> {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return null;

  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    console.error("Supabase server environment is not configured");
    return null;
  }

  try {
    const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
      headers: { authorization, apikey: anonKey },
    });
    if (!response.ok) return null;
    const user = await response.json() as { id?: unknown; email?: unknown };
    if (typeof user.id !== "string") return null;
    return {
      id: user.id,
      email: typeof user.email === "string" ? user.email : undefined,
    };
  } catch (error) {
    console.error("Supabase authentication check failed", error);
    return null;
  }
}

export function checkRateLimit(key: string, maximum = 10): boolean {
  const now = Date.now();
  const current = rateLimit.get(key);
  if (!current || now >= current.resetAt) {
    rateLimit.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (current.count >= maximum) return false;
  current.count += 1;
  return true;
}

export function clientAddress(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return value?.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
}

