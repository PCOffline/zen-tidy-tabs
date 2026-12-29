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

export const isOther = (name: string): boolean =>
  normalizeName(name) === normalizeName(OTHER);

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

/** An index into the source tabs; anything unusable becomes one no tab has. */
const toIndex = (raw: unknown): number => {
  if (typeof raw === "string" && /^\d+$/.test(raw)) {
    return Number(raw);
  }
  return typeof raw === "number" ? raw : -1;
};

/** Merge groups that share a name into the first of them (TIDY-21). */
const mergeByName = <Tab>(
  groups: PlannedGroup<Tab>[],
): Map<string, PlannedGroup<Tab>> => {
  const byName = new Map<string, PlannedGroup<Tab>>();
  for (const { name, tabs } of groups) {
    const key = normalizeName(name);
    const first = byName.get(key);
    byName.set(key, {
      name: first?.name ?? name,
      tabs: [...(first?.tabs ?? []), ...tabs],
    });
  }
  return byName;
};

/**
 * Turn the model's reply into groups of real tabs. The reply is untrusted
 * (TIDY-20): a malformed entry costs at most that entry, every tab ends up in
 * exactly one group (TIDY-8), and surplus singletons fold into a trailing
 * "Other" (TIDY-13). Throws when nothing in the reply is usable (TIDY-22).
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
    const index = toIndex(raw);
    const tab = unclaimed.get(index);
    return tab !== undefined && unclaimed.delete(index) ? [tab] : [];
  };
  const groups = mergeByName(
    entries
      .map((entry) => ({
        name: String(entry?.name ?? "").trim() || "Group",
        tabs: (Array.isArray(entry?.tabs) ? entry.tabs : []).flatMap(claim),
      }))
      .filter((group) => group.tabs.length > 0),
  );
  if (groups.size === 0) {
    throw new Error("the model's reply contained no usable groups.");
  }

  const leftovers = groups.get(normalizeName(OTHER))?.tabs ?? [];
  groups.delete(normalizeName(OTHER));
  const named = [...groups.values()];
  let singletonBudget = named.filter((g) => g.tabs.length > 1).length;
  const kept: PlannedGroup<Tab>[] = [];
  for (const group of named) {
    if (group.tabs.length > 1 || singletonBudget-- > 0) {
      kept.push(group);
    } else {
      leftovers.push(...group.tabs);
    }
  }
  leftovers.push(...unclaimed.values());
  if (leftovers.length > 0) {
    Log.ai.debug(`Putting ${leftovers.length} tab(s) in "${OTHER}".`);
    kept.push({ name: OTHER, tabs: leftovers });
  }
  return kept;
};
