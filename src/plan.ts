import { CONFIG } from "./config.ts";
import { Log } from "./logger.ts";

export interface PlannedGroup<Tab> {
  name: string;
  tabs: Tab[];
}

const OTHER = "Other";

/** Group names match regardless of case and surrounding space (TIDY-7). */
export const normalizeName = (name: string): string =>
  name.trim().toLowerCase();

/** Parse the reply, tolerating code fences and prose around the object. */
const parseReply = (text: string): unknown => {
  const attempts = [text, text.match(/\{[\s\S]*\}/)?.[0]];
  for (const candidate of attempts) {
    try {
      return JSON.parse(candidate ?? "");
    } catch {
      // Not JSON as it stands; fall through to the next candidate.
    }
  }
  const preview = text.slice(0, CONFIG.api.outputPreviewMaxChars);
  throw new Error(`Could not parse model output: ${preview}`);
};

/**
 * Turn the model's reply into groups of real tabs. The reply is untrusted
 * (TIDY-20): a malformed entry costs at most that entry, every tab ends up in
 * exactly one group (TIDY-8), and surplus singletons fold into a trailing
 * "Other" (TIDY-13).
 */
export const parsePlan = <Tab>(
  text: string,
  sourceTabs: readonly Tab[],
): PlannedGroup<Tab>[] => {
  const reply = parseReply(text) as {
    groups?: { name?: unknown; tabs?: unknown }[];
  } | null;
  const entries = Array.isArray(reply?.groups) ? reply.groups : [];

  const unclaimed = new Map(sourceTabs.entries());
  const claim = (raw: unknown): Tab[] => {
    const index = typeof raw === "string" ? Number(raw) : (raw as number);
    const tab = unclaimed.get(index);
    return tab !== undefined && unclaimed.delete(index) ? [tab] : [];
  };
  const groups = entries
    .map((entry) => ({
      name: String(entry?.name ?? "").trim() || "Group",
      tabs: (Array.isArray(entry?.tabs) ? entry.tabs : []).flatMap(claim),
    }))
    .filter((group) => group.tabs.length > 0);

  let singletonBudget = groups.filter((g) => g.tabs.length > 1).length;
  const kept: PlannedGroup<Tab>[] = [];
  const leftovers: Tab[] = [];
  for (const group of groups) {
    if (group.tabs.length > 1 || singletonBudget-- > 0) {
      kept.push(group);
    } else {
      leftovers.push(...group.tabs);
    }
  }
  leftovers.push(...unclaimed.values());
  if (leftovers.length > 0) {
    Log.ai.debug(`Folding ${leftovers.length} leftover tab(s) into "Other".`);
    kept.push({ name: OTHER, tabs: leftovers });
  }
  return kept;
};
