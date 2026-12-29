import { CONFIG } from "./config.ts";
import { Log } from "./logger.ts";
import type { ChatMessage } from "./prompt.ts";

export interface CompletionRequest {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  /** JSON Schema for the reply, enforced as far as the model supports it. */
  schema: object;
  maxTokens: number;
}

interface CompletionResponse {
  error?: { message?: string };
  choices?: {
    message?: {
      content?: string | { text?: string; content?: string }[];
      reasoning?: string;
    };
    finish_reason?: string;
  }[];
  model?: string;
  usage?: unknown;
}

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, detail: string) {
    super(`OpenRouter ${status}: ${detail}`);
    this.status = status;
  }
}

const post = async (
  body: object,
  apiKey: string,
): Promise<CompletionResponse> => {
  const { endpoint, timeoutMs, errorBodyMaxChars, referer, title } = CONFIG.api;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": referer,
        "X-Title": title,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    if (controller.signal.aborted) {
      throw new Error(
        `OpenRouter request timed out after ${timeoutMs / 1000}s`,
      );
    }
    Log.ai.error(`Network error while contacting ${endpoint}.`, e);
    throw e;
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const detail = (await response.text()).slice(0, errorBodyMaxChars);
    throw new HttpError(response.status, detail);
  }
  return (await response.json()) as CompletionResponse;
};

const rejectsFormat = (e: unknown): boolean =>
  e instanceof HttpError &&
  e.status === 400 &&
  /response_format|json/i.test(e.message);

/** The assistant's text, or an error that says why there is none (TIDY-17). */
const extractText = (data: CompletionResponse): string => {
  if (data.error) {
    const detail = data.error.message || JSON.stringify(data.error);
    throw new Error(`API error: ${detail}`);
  }

  const choice = data.choices?.[0];
  const context = {
    model: data.model,
    usage: data.usage,
    finishReason: choice?.finish_reason,
  };
  if (choice?.finish_reason === "length") {
    Log.ai.error("The model response was truncated.", context);
    throw new Error(
      "Model response was truncated before completing the JSON (hit the " +
        "output token limit). Try tidying fewer tabs or use a model with a " +
        "larger output budget.",
    );
  }

  const raw = choice?.message?.content ?? "";
  const text = (
    Array.isArray(raw)
      ? raw.map((part) => part?.text ?? part?.content ?? "").join("")
      : raw
  ).trim();
  if (!text) {
    // Reasoning prose may contain a {…} block, so it is never used as a reply.
    Log.ai.error("The model returned an empty completion.", {
      ...context,
      reasoningOnly: Boolean(choice?.message?.reasoning),
    });
    throw new Error(
      "Model returned empty content. Try a concrete instruct model " +
        "(e.g. openai/gpt-4o-mini) instead of a free/reasoning router.",
    );
  }
  return text;
};

/**
 * Ask the model for a reply and return its text. Loosens the output contract
 * when the model rejects it (json_schema → json_object → none, TIDY-16) and
 * throws a user-presentable error for every way a reply can be unusable.
 */
export const complete = async ({
  apiKey,
  model,
  messages,
  schema,
  maxTokens,
}: CompletionRequest): Promise<string> => {
  const base = {
    model,
    temperature: CONFIG.api.temperature,
    seed: CONFIG.api.seed,
    max_tokens: maxTokens,
    messages,
  };
  const strict = {
    type: "json_schema",
    json_schema: { name: "tidy_groups", strict: true, schema },
  };
  for (const response_format of [strict, { type: "json_object" }]) {
    try {
      return extractText(await post({ ...base, response_format }, apiKey));
    } catch (e) {
      if (!rejectsFormat(e)) {
        throw e;
      }
      Log.ai.warn(
        `Model "${model}" rejected response_format=${response_format.type}; retrying with a looser contract.`,
      );
    }
  }
  return extractText(await post(base, apiKey));
};
