import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyCors, checkRateLimit, requireUser } from "../server/apiSecurity";

interface PrintBookRequest {
  productType: "hardcover-photo" | "softcover-photo";
  pdfUrl: string;
  shipping: {
    name: string;
    street1: string;
    street2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
}

function validText(value: unknown, maximum: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum;
}

function validateOrder(input: unknown): PrintBookRequest | null {
  if (!input || typeof input !== "object") return null;
  const order = input as Partial<PrintBookRequest>;
  if (order.productType !== "hardcover-photo" && order.productType !== "softcover-photo") return null;
  if (!validText(order.pdfUrl, 2_000)) return null;
  try {
    if (new URL(order.pdfUrl).protocol !== "https:") return null;
  } catch {
    return null;
  }
  const shipping = order.shipping;
  if (!shipping || !validText(shipping.name, 120) || !validText(shipping.street1, 200)) return null;
  if (!validText(shipping.city, 120) || !validText(shipping.state, 80)) return null;
  if (!validText(shipping.postalCode, 32) || !validText(shipping.country, 2)) return null;
  if (shipping.street2 !== undefined && shipping.street2.length > 200) return null;
  return order as PrintBookRequest;
}

function luluBase(): string {
  return process.env.LULU_SANDBOX === "false" ? "https://api.lulu.com" : "https://api.sandbox.lulu.com";
}

async function getLuluToken(base: string): Promise<string> {
  const configured = process.env.LULU_BASE64_KEY;
  const clientKey = process.env.LULU_CLIENT_KEY;
  const secretKey = process.env.LULU_SECRET_KEY;
  const basicKey = configured || (clientKey && secretKey
    ? Buffer.from(`${clientKey}:${secretKey}`).toString("base64")
    : undefined);
  if (!basicKey) throw new Error("Lulu is not configured");

  const response = await fetch(`${base}/auth/realms/glasstree/protocol/openid-connect/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!response.ok) throw new Error(`Lulu authentication returned ${response.status}`);
  const data = await response.json() as { access_token?: string };
  if (!data.access_token) throw new Error("Lulu returned no access token");
  return data.access_token;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!applyCors(req, res)) return res.status(403).json({ error: "Origin not allowed" });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to order a photo book" });
  if (process.env.ENABLE_PAID_PRINT_ORDERS !== "true") {
    return res.status(503).json({ error: "Printed photo books are not available yet. Export a PDF instead." });
  }
  if (!checkRateLimit(`print-book:${user.id}`, 3)) {
    return res.status(429).json({ error: "Too many order attempts. Try again in a minute." });
  }
  const order = validateOrder(req.body);
  if (!order) return res.status(400).json({ error: "Invalid print order" });

  try {
    const base = luluBase();
    const token = await getLuluToken(base);
    const externalId = `vybr-${user.id}-${Date.now()}`;
    const response = await fetch(`${base}/print-jobs/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        external_id: externalId,
        contact_email: user.email ?? process.env.LULU_CONTACT_EMAIL,
        line_items: [{
          external_id: `${externalId}-book`,
          title: "VYBR Travel Photo Book",
          cover: { source_url: order.pdfUrl },
          interior: { source_url: order.pdfUrl },
          pod_package_id: order.productType === "hardcover-photo"
            ? "0850X1100FCPERFCW"
            : "0850X1100BWPERFPW",
          quantity: 1,
        }],
        shipping_address: {
          name: order.shipping.name,
          street1: order.shipping.street1,
          street2: order.shipping.street2 || undefined,
          city: order.shipping.city,
          state_code: order.shipping.state,
          postcode: order.shipping.postalCode,
          country_code: order.shipping.country.toUpperCase(),
        },
        shipping_level: "MAIL",
      }),
    });
    if (!response.ok) {
      console.error("Lulu print request failed", response.status, await response.text());
      return res.status(502).json({ error: "The print provider rejected this order" });
    }
    const data = await response.json() as {
      id?: string;
      status?: { tracking_urls?: string[] };
      costs?: { total_cost_incl_tax?: string | number; currency?: string };
    };
    const amount = Number(data.costs?.total_cost_incl_tax);
    return res.status(200).json({
      success: true,
      orderId: data.id,
      trackingUrl: data.status?.tracking_urls?.[0],
      price: Number.isFinite(amount)
        ? { amount, currency: data.costs?.currency ?? "USD" }
        : undefined,
    });
  } catch (error) {
    console.error("Print order failed", error);
    return res.status(502).json({ error: "Photo-book ordering is temporarily unavailable" });
  }
}

