import { chatWithClaude, extractClaudeText } from "./claude";
import { buildSystemPrompt } from "./prompts";

export type AIProvider = "anthropic" | "openai";

interface TextGenerationInput {
  message: string;
  systemCtx: Parameters<typeof buildSystemPrompt>[0];
  plannerSummary: string;
}

export function getConfiguredAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER?.toLowerCase();
  return provider === "openai" ? "openai" : "anthropic";
}

export async function generatePlannerNarration({
  message,
  systemCtx,
  plannerSummary,
}: TextGenerationInput) {
  const provider = getConfiguredAIProvider();
  const providerPrompt = buildProviderPrompt(message, plannerSummary);

  try {
    if (provider === "openai") {
      return await chatWithOpenAI(providerPrompt, systemCtx);
    }

    return await chatWithAnthropic(providerPrompt, systemCtx);
  } catch (error) {
    console.error(`[ai-provider:${provider}]`, error);
    return null;
  }
}

async function chatWithAnthropic(
  prompt: string,
  systemCtx: Parameters<typeof buildSystemPrompt>[0]
) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === "your-api-key-here") {
    return null;
  }

  const response = await chatWithClaude([{ role: "user", content: prompt }], systemCtx);
  return extractClaudeText(response) || null;
}

async function chatWithOpenAI(
  prompt: string,
  systemCtx: Parameters<typeof buildSystemPrompt>[0]
) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;

  if (!apiKey || !model) {
    return null;
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      instructions: buildSystemPrompt(systemCtx),
      input: [
        {
          role: "user",
          content: [{ type: "input_text", text: prompt }],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI error ${response.status}`);
  }

  const data = await response.json();
  return extractOpenAIText(data);
}

function buildProviderPrompt(message: string, plannerSummary: string) {
  return `${message}

Planner draft:
${plannerSummary}

Write a warm travel reply in under 140 words.
- Stick to the listed places only.
- Mention that the route and journey were updated when applicable.
- Keep it practical and easy to skim.`;
}

function extractOpenAIText(response: any) {
  if (typeof response?.output_text === "string" && response.output_text.trim()) {
    return response.output_text.trim();
  }

  const text = response?.output
    ?.flatMap((item: any) => item.content ?? [])
    ?.filter((content: any) => content.type === "output_text")
    ?.map((content: any) => content.text)
    ?.join("\n")
    ?.trim();

  return text || null;
}
