export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function validateMessages(input: unknown): LLMMessage[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 30) return null;
  let totalLength = 0;
  const messages: LLMMessage[] = [];

  for (const item of input) {
    if (!item || typeof item !== "object") return null;
    const { role, content } = item as { role?: unknown; content?: unknown };
    if (role !== "system" && role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string" || content.length === 0 || content.length > 30_000) return null;
    totalLength += content.length;
    if (totalLength > 60_000) return null;
    messages.push({ role, content });
  }

  return messages;
}

async function callOpenAI(messages: LLMMessage[]): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OpenAI is not configured");
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-6.2-sol",
      messages,
      response_format: { type: "json_object" },
    }),
  });
  if (!response.ok) throw new Error(`OpenAI returned ${response.status}`);
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("OpenAI returned no content");
  return content;
}

async function callAnthropic(messages: LLMMessage[]): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("Anthropic is not configured");
  const system = messages.find((message) => message.role === "system")?.content ?? "";
  const userMessages = messages.filter((message) => message.role !== "system");
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5",
      max_tokens: 8_096,
      system,
      messages: userMessages,
    }),
  });
  if (!response.ok) throw new Error(`Anthropic returned ${response.status}`);
  const data = await response.json() as { content?: Array<{ text?: string }> };
  const content = data.content?.[0]?.text;
  if (!content) throw new Error("Anthropic returned no content");
  return content;
}

async function callGemini(messages: LLMMessage[]): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Gemini is not configured");
  const model = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
  const combined = messages.map((message) => `${message.role}: ${message.content}`).join("\n\n");
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: combined }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    },
  );
  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
  const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) throw new Error("Gemini returned no content");
  return content;
}

const providers = [
  { name: "OpenAI", call: callOpenAI },
  { name: "Anthropic", call: callAnthropic },
  { name: "Gemini", call: callGemini },
];

export async function callAvailableProvider(messages: LLMMessage[], operation: string): Promise<string> {
  const errors: string[] = [];
  for (const provider of providers) {
    try {
      const content = await provider.call(messages);
      console.info(`[${operation}] ${provider.name} succeeded`);
      return content;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown provider error";
      errors.push(`${provider.name}: ${message}`);
    }
  }
  console.error(`[${operation}] all providers failed`, errors);
  throw new Error("No AI provider is currently available");
}

