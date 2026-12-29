import assert from "node:assert/strict";
import { afterEach, describe, mock, test } from "node:test";
import { complete } from "../../src/openrouter.ts";

const SCHEMA = { type: "object" };

const request = () =>
  complete({
    apiKey: "test-key",
    model: "acme/model",
    messages: [{ role: "user", content: "Hi" }],
    schema: SCHEMA,
    maxTokens: 512,
  });

const ok = (choice: object): Response =>
  Response.json({ choices: [{ finish_reason: "stop", ...choice }] });

const text = (content: unknown): Response => ok({ message: { content } });

const rejectsFormat = (): Response =>
  new Response("response_format is not supported", { status: 400 });

interface SentBody {
  model: string;
  temperature: number;
  seed: number;
  max_tokens: number;
  response_format?: { type: string; json_schema?: object };
}

/** Answer successive requests with `replies`; returns the bodies sent. */
const serve = (...replies: Response[]): SentBody[] => {
  const sent: SentBody[] = [];
  mock.method(globalThis, "fetch", (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)) as SentBody);
    const reply = replies.shift();
    assert.ok(reply, "an unexpected extra request was made");
    return Promise.resolve(reply);
  });
  return sent;
};

const silence = () => {
  mock.method(console, "warn", () => undefined);
  mock.method(console, "error", () => undefined);
};

describe("complete", () => {
  afterEach(() => {
    mock.timers.reset();
    mock.restoreAll();
  });

  test("resolves to the assistant's text", async () => {
    serve(text("  hello  "));
    assert.equal(await request(), "hello");
  });

  test("joins a reply that arrives in parts", async () => {
    serve(text([{ text: "hel" }, { content: "lo" }]));
    assert.equal(await request(), "hello");
  });

  test("sends deterministic sampling parameters", async () => {
    const sent = serve(text("a"), text("b"));
    await request();
    await request();
    const [first, second] = sent;
    assert.equal(first?.temperature, 0);
    assert.equal(typeof first?.seed, "number");
    assert.equal(second?.seed, first?.seed);
  });

  test("requests schema-enforced structured output", async () => {
    const sent = serve(text("a"));
    await request();
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0]?.response_format, {
      type: "json_schema",
      json_schema: { name: "tidy_groups", strict: true, schema: SCHEMA },
    });
  });

  test("loosens the output contract each time the model rejects it", async () => {
    silence();
    const sent = serve(rejectsFormat(), rejectsFormat(), text("done"));
    assert.equal(await request(), "done");
    assert.deepEqual(
      sent.map((body) => body.response_format?.type),
      ["json_schema", "json_object", undefined],
    );
  });

  test("does not retry any other error", async () => {
    serve(new Response("no credit", { status: 402 }));
    await assert.rejects(request(), /OpenRouter 402: no credit/);
    serve(new Response("bad model name", { status: 400 }));
    await assert.rejects(request(), /OpenRouter 400: bad model name/);
  });

  test("reports an error delivered with HTTP 200", async () => {
    serve(Response.json({ error: { message: "upstream is down" } }));
    await assert.rejects(request(), /API error: upstream is down/);
  });

  test("names truncation when the reply hits the token limit", async () => {
    silence();
    serve(ok({ finish_reason: "length", message: { content: '{"gro' } }));
    await assert.rejects(request(), /truncated.*token limit/s);
  });

  test("rejects a reasoning-only reply instead of using the reasoning", async () => {
    silence();
    serve(ok({ message: { content: "", reasoning: '{"groups":[]}' } }));
    await assert.rejects(request(), /empty content.*instruct model/s);
  });

  /** Fail as `fetch` and body reads do once their request is aborted. */
  const untilAborted = (signal: AbortSignal | null | undefined) =>
    new Promise<never>((_resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason));
    });

  const rejectsAfterDeadline = async (): Promise<void> => {
    const outcome = assert.rejects(request(), /timed out after 90s/);
    // Let the request reach the point where it waits.
    await new Promise(setImmediate);
    mock.timers.tick(90_000);
    await outcome;
  };

  test("times out while waiting for the reply", async () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    mock.method(globalThis, "fetch", (_url: string, init: RequestInit) =>
      untilAborted(init.signal),
    );
    await rejectsAfterDeadline();
  });

  test("times out when the reply stalls halfway", async () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    mock.method(globalThis, "fetch", (_url: string, init: RequestInit) => {
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"choices":'));
          untilAborted(init.signal).catch((e) => controller.error(e));
        },
      });
      return Promise.resolve(new Response(body));
    });
    await rejectsAfterDeadline();
  });
});
