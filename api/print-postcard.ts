import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyCors, checkRateLimit, requireUser } from "../server/apiSecurity";

interface PostcardRequest {
  photoUrl: string;
  message: string;
  recipientName: string;
  address: {
    street1: string;
    street2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
}

function text(value: unknown, maximum: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum;
}

function validatePostcard(input: unknown): PostcardRequest | null {
  if (!input || typeof input !== "object") return null;
  const postcard = input as Partial<PostcardRequest>;
  if (!text(postcard.photoUrl, 2_000) || !text(postcard.message, 2_000)) return null;
  if (!text(postcard.recipientName, 120) || !postcard.address) return null;
  try {
    if (new URL(postcard.photoUrl).protocol !== "https:") return null;
  } catch {
    return null;
  }
  const address = postcard.address;
  if (!text(address.street1, 200) || !text(address.city, 120) || !text(address.state, 80)) return null;
  if (!text(address.postalCode, 32) || !text(address.country, 2)) return null;
  if (address.street2 !== undefined && address.street2.length > 200) return null;
  return postcard as PostcardRequest;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!applyCors(req, res)) return res.status(403).json({ error: "Origin not allowed" });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to mail a postcard" });
  if (process.env.ENABLE_PAID_PRINT_ORDERS !== "true") {
    return res.status(503).json({ error: "Printed postcards are not available yet. Send a digital postcard instead." });
  }
  if (!checkRateLimit(`print-postcard:${user.id}`, 5)) {
    return res.status(429).json({ error: "Too many mailing attempts. Try again in a minute." });
  }
  const postcard = validatePostcard(req.body);
  if (!postcard) return res.status(400).json({ error: "Invalid postcard" });
  const key = process.env.THANKS_IO_API_KEY;
  if (!key) return res.status(503).json({ error: "Printed postcards are not configured" });

  try {
    const response = await fetch("https://api.thanks.io/api/v2/send/postcard", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        front_image_url: postcard.photoUrl,
        handwriting_style: 0,
        message: `${postcard.message}\n\nSent with VYBR`,
        recipients: [{
          name: postcard.recipientName,
          address: postcard.address.street1,
          address2: postcard.address.street2 || undefined,
          city: postcard.address.city,
          state: postcard.address.state,
          postal_code: postcard.address.postalCode,
          country: postcard.address.country,
        }],
      }),
    });
    if (!response.ok) {
      console.error("Thanks.io request failed", response.status, await response.text());
      return res.status(502).json({ error: "The postcard provider rejected this request" });
    }
    const data = await response.json() as { id?: string; order_id?: string };
    return res.status(200).json({ success: true, providerId: data.id ?? data.order_id });
  } catch (error) {
    console.error("Postcard request failed", error);
    return res.status(502).json({ error: "Printed postcard delivery is temporarily unavailable" });
  }
}

