import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyCors, checkRateLimit, clientAddress, requireUser } from "../server/apiSecurity";
import { callAvailableProvider, validateMessages } from "../server/llmProviders";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!applyCors(req, res)) return res.status(403).json({ error: "Origin not allowed" });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to generate an itinerary" });
  if (!checkRateLimit(`generate:${user.id}:${clientAddress(req)}`)) {
    return res.status(429).json({ error: "Too many requests. Try again in a minute." });
  }

  const messages = validateMessages((req.body as { messages?: unknown } | undefined)?.messages);
  if (!messages) return res.status(400).json({ error: "Invalid messages" });

  try {
    const content = await callAvailableProvider(messages, "generate");
    return res.status(200).json({ content });
  } catch {
    return res.status(502).json({ error: "Itinerary generation is temporarily unavailable" });
  }
}
