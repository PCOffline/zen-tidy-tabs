import type { Chrome } from "../chrome";

/** What the model is asked for: `{ groups: [{ name, tabs: [index] }] }`. */
export interface GroupingPlan {
  groups: { name: string; tabs: number[] }[];
}

/** One tab as it appears in the request (TIDY-5). */
export interface SnapshotEntry {
  i: number;
  title: string;
  url?: string;
  group?: string;
}

interface ChatRequest {
  model?: string;
  messages?: { role: string; content: string }[];
}

/**
 * The model, replaced by a stub of the window's `fetch`. Nothing in the suite
 * reaches the network. How requests are built and replies parsed is covered by
 * the unit tests; specs use this to drive whole runs.
 */
export class ModelStub {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  /**
   * Answer every request with this plan, or with JSON that isn't one. `hold`
   * waits for {@link release}.
   */
  async replyWith(
    plan: GroupingPlan | { error: string },
    options: { hold?: boolean } = {},
  ): Promise<void> {
    const completion = {
      choices: [
        { message: { content: JSON.stringify(plan) }, finish_reason: "stop" },
      ],
    };
    await this.install(200, JSON.stringify(completion), options.hold);
  }

  /** Answer every request with an HTTP error. */
  async failWith(status: number, body: string): Promise<void> {
    await this.install(status, body);
  }

  /** Let the held replies through. */
  async release(): Promise<void> {
    await this.chrome.exec(() => window.__zenTidyTabsModel?.release());
  }

  /** Let only the oldest held reply through. */
  async releaseFirst(): Promise<void> {
    await this.chrome.exec(() => window.__zenTidyTabsModel?.releaseFirst());
  }

  /** Release anything held and put the real `fetch` back. */
  async restore(): Promise<void> {
    await this.chrome.exec(() => {
      const stub = window.__zenTidyTabsModel;
      if (stub) {
        stub.release();
        window.fetch = stub.originalFetch;
        window.__zenTidyTabsModel = undefined;
      }
    });
  }

  callCount(): Promise<number> {
    return this.chrome.exec(
      () => window.__zenTidyTabsModel?.requests.length ?? 0,
    );
  }

  async waitForCall(count = 1): Promise<void> {
    await this.chrome.waitUntil(
      async () => (await this.callCount()) >= count,
      `the model was not called ${count} time(s)`,
      15_000,
    );
  }

  /** The most recent request. */
  async lastRequest(): Promise<ChatRequest> {
    await this.waitForCall();
    const body = await this.chrome.exec(
      () => window.__zenTidyTabsModel?.requests.at(-1) ?? "",
    );
    return JSON.parse(body) as ChatRequest;
  }

  /** The tabs described by the most recent request. */
  async lastSnapshot(): Promise<SnapshotEntry[]> {
    const { messages } = await this.lastRequest();
    const user = messages?.find((message) => message.role === "user");
    const json = user?.content.match(/<tabs>([\s\S]*)<\/tabs>/)?.[1];
    if (!json) {
      throw new Error("the request has no <tabs> block");
    }
    return JSON.parse(json) as SnapshotEntry[];
  }

  private async install(
    status: number,
    body: string,
    hold = false,
  ): Promise<void> {
    await this.restore();
    await this.chrome.exec(
      (replyStatus: number, replyBody: string, isHeld: boolean) => {
        const requests: string[] = [];
        const held: (() => void)[] = [];
        let isHolding = isHeld;
        window.__zenTidyTabsModel = {
          originalFetch: window.fetch,
          requests,
          releaseFirst: () => held.shift()?.(),
          release: () => {
            isHolding = false;
            for (const letThrough of held.splice(0)) {
              letThrough();
            }
          },
        };
        window.fetch = async (_url, init) => {
          requests.push(String(init?.body));
          if (isHolding) {
            await new Promise<void>((resolve) => held.push(resolve));
          }
          return new Response(replyBody, { status: replyStatus });
        };
      },
      status,
      body,
      hold,
    );
  }
}
