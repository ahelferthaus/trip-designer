import { supabase } from "./supabase";
import { authenticatedPost } from "./authenticatedFetch";

// --- Provider Abstraction ---
// Supports: 'lulu' (recommended), 'blurb' (future), 'pdf' (digital only)

export interface ShippingAddress {
  name: string;
  street1: string;
  street2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string; // ISO 2-letter (US, GB, etc.)
}

export interface PrintOrder {
  bookId: string;
  provider: "lulu" | "blurb" | "pdf";
  productType: "hardcover-photo" | "softcover-photo";
  pageCount: number;
  shipping: ShippingAddress;
  pdfUrl?: string; // URL to the uploaded PDF
}

export interface OrderResult {
  success: boolean;
  orderId?: string;
  trackingUrl?: string;
  error?: string;
  estimatedDelivery?: string;
  price?: { amount: number; currency: string };
}

export async function submitPrintOrder(order: PrintOrder): Promise<OrderResult> {
  if (order.provider === "pdf") {
    // Digital only — no print provider needed
    return {
      success: true,
      orderId: `pdf-${Date.now()}`,
      price: { amount: 0, currency: "USD" },
    };
  }

  if (order.provider === "lulu") {
    try {
      if (!order.pdfUrl) return { success: false, error: "Export the book before ordering a print" };
      return await authenticatedPost<OrderResult>("/api/print-book", {
        productType: order.productType,
        pdfUrl: order.pdfUrl,
        shipping: order.shipping,
      });
    } catch (err) {
      return { success: false, error: `Print order failed: ${err instanceof Error ? err.message : "Unknown error"}` };
    }
  }

  return { success: false, error: `Unsupported provider: ${order.provider}` };
}

// --- Order persistence ---

export async function saveOrderToBook(
  bookId: string,
  orderId: string,
  provider: string,
  meta: Record<string, unknown>
): Promise<void> {
  if (!supabase) return;
  await supabase
    .from("photo_books")
    .update({
      status: "ordered",
      order_id: orderId,
      order_provider: provider,
      order_meta: meta,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookId);
}
