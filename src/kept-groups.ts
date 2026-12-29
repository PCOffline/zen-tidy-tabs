import { isOther, normalizeName, type PlannedGroup } from "./plan.ts";

/** Whether the shared tabs are more than half of both groups' tabs. */
const areMostlyTheSame = <Tab>(
  a: PlannedGroup<Tab>,
  b: PlannedGroup<Tab>,
): boolean => {
  const shared = a.tabs.filter((tab) => b.tabs.includes(tab)).length;
  return shared * 2 > a.tabs.length && shared * 2 > b.tabs.length;
};

/**
 * Which existing group each planned group keeps: the one with its name
 * (TIDY-7), or else a renamed one with mostly the same tabs (TIDY-24). More
 * than half of both groups means that no group can match twice.
 */
export const matchKeptGroups = <Tab, Group extends PlannedGroup<Tab>>(
  planned: readonly PlannedGroup<Tab>[],
  existing: readonly Group[],
): Map<PlannedGroup<Tab>, Group> => {
  const byName = new Map(existing.map((g) => [normalizeName(g.name), g]));
  const plannedNames = new Set(planned.map((g) => normalizeName(g.name)));
  const renamed = existing.filter(
    (g) => !isOther(g.name) && !plannedNames.has(normalizeName(g.name)),
  );

  const kept = new Map<PlannedGroup<Tab>, Group>();
  for (const plan of planned) {
    const match =
      byName.get(normalizeName(plan.name)) ??
      (isOther(plan.name)
        ? undefined
        : renamed.find((group) => areMostlyTheSame(plan, group)));
    if (match) {
      kept.set(plan, match);
    }
  }
  return kept;
};
