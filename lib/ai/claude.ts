import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt } from "./prompts";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function chatWithClaude(
  messages: { role: "user" | "assistant"; content: string }[],
  systemCtx: Parameters<typeof buildSystemPrompt>[0]
) {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    system: buildSystemPrompt(systemCtx),
    messages,
  });
  return response;
}

export function extractClaudeText(response: Awaited<ReturnType<typeof chatWithClaude>>) {
  return response.content
    .filter((block: any) => block.type === "text")
    .map((block: any) => block.text)
    .join("\n")
    .trim();
}
