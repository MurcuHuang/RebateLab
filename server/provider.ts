import { instructions, outputSchema, ground } from "../src/domain/triage.ts";
import { z } from "zod";

export const models = {
  ollama: "rebatelab-qwen35:2b",
  challenger: "rebatelab-qwen35:4b",
  kimi: "kimi-k3.1-pro",
} as const;
export type Provider = keyof typeof models;
export function requestFor(
  provider: Provider,
  note: string,
  key?: string,
): { url: string; headers: Record<string, string>; body: object } {
  const messages = [
    { role: "system", content: instructions },
    { role: "user", content: JSON.stringify({ appeal: note }) },
  ];
  const model = models[provider];
  if (provider === "kimi") {
    if (!key) throw Error("MOONSHOT_API_KEY required");
    return {
      url: "https://api.moonshot.ai/v1/chat/completions",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: {
        model,
        messages,
        reasoning_effort: "low",
        max_tokens: 2048,
        response_format: {
          type: "json_schema",
          json_schema: { name: "appeal", strict: true, schema: outputSchema },
        },
      },
    };
  }
  return {
    url: "http://127.0.0.1:11434/api/chat",
    headers: { "Content-Type": "application/json" },
    body: {
      model,
      messages,
      think: false,
      stream: false,
      format: outputSchema,
      options: { temperature: 0, seed: 42, num_predict: 256, num_ctx: 4096 },
    },
  };
}
const message = z.object({ content: z.string() });
const count = z.int().nonnegative();
const cloud = z.object({
  choices: z.array(z.object({ finish_reason: z.literal("stop"), message })).length(1),
  usage: z.object({ prompt_tokens: count, completion_tokens: count }),
});
const local = z.object({
  message,
  done: z.literal(true),
  done_reason: z.literal("stop"),
  prompt_eval_count: count,
  eval_count: count,
});
export async function infer(
  provider: Provider,
  note: string,
  key?: string,
  transport: typeof fetch = fetch,
  timeout = 60000,
) {
  const req = requestFor(provider, note, key);
  const res = await transport(req.url, {
    method: "POST",
    headers: req.headers,
    body: JSON.stringify(req.body),
    signal: AbortSignal.timeout(timeout),
    redirect: "error",
  });
  if (!res.ok) throw Error("HTTP " + res.status);
  const data: unknown = await res.json();
  if (provider === "kimi") {
    const parsed = cloud.parse(data);
    return {
      prediction: ground(note, JSON.parse(parsed.choices[0]!.message.content)),
      input: parsed.usage.prompt_tokens,
      output: parsed.usage.completion_tokens,
    };
  }
  const parsed = local.parse(data);
  return {
    prediction: ground(note, JSON.parse(parsed.message.content)),
    input: parsed.prompt_eval_count,
    output: parsed.eval_count,
  };
}
