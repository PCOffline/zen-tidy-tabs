import { CONFIG } from "./config.ts";
import { applyPlan, sweepEmptyGroupsSoon } from "./groups.ts";
import { isCurrentLoad } from "./lifecycle.ts";
import { Log } from "./logger.ts";
import { notify } from "./notify.ts";
import { complete } from "./openrouter.ts";
import { parsePlan } from "./plan.ts";
import { prefs } from "./prefs.ts";
import { buildMessages, PLAN_SCHEMA } from "./prompt.ts";
import { collectTabs, snapshotTabs } from "./tabs.ts";
import { setBusy } from "./ui/control.ts";

let running = false;

const tokenBudget = (tabCount: number): number => {
  const { maxTokens, maxTokensCeiling, tokensPerTab, tokensBuffer } =
    CONFIG.api;
  const wanted = tabCount * tokensPerTab + tokensBuffer;
  return Math.min(maxTokensCeiling, Math.max(maxTokens, wanted));
};

const tidy = async (tabs: ZenTab[], apiKey: string): Promise<void> => {
  const model = prefs.model();
  Log.tidy.info(`Tidying ${tabs.length} tab(s) with "${model}".`);
  const reply = await complete({
    apiKey,
    model,
    messages: buildMessages(snapshotTabs(tabs)),
    schema: PLAN_SCHEMA,
    maxTokens: tokenBudget(tabs.length),
  });
  if (!isCurrentLoad()) {
    throw new Error("the script was reloaded during the run.");
  }
  const plan = parsePlan(reply, tabs);
  Log.tidy.info(
    "Grouping plan:",
    plan.map((group) => `${group.name}(${group.tabs.length})`).join(", "),
  );

  const { realized, failed, sorted } = applyPlan(plan);
  sweepEmptyGroupsSoon();
  if (realized === 0) {
    throw new Error(
      failed > 0
        ? "no groups could be created."
        : "the tabs were closed or left this workspace during the run.",
    );
  }
  if (failed > 0) {
    notify(`Tidied into ${realized} groups; ${failed} could not be created.`, {
      isError: true,
    });
  } else {
    notify(`Sorted ${sorted} tabs into ${realized} groups.`);
  }
};

/** One tidy run, start to finish (SPEC §2). Never rejects; it notifies. */
export const runTidy = async (): Promise<void> => {
  if (running) {
    Log.tidy.debug("Ignoring activation: a tidy run is already in progress.");
    return;
  }
  const apiKey = prefs.apiKey();
  if (!apiKey) {
    notify(`Set your key in about:config → ${CONFIG.prefs.apiKey}`, {
      isError: true,
    });
    return;
  }
  const { minTabs } = CONFIG.grouping;
  const tabs = collectTabs();
  if (tabs.length < minTabs) {
    notify(`Need at least ${minTabs} tabs to tidy.`, { isError: true });
    return;
  }

  running = true;
  setBusy(true);
  try {
    await tidy(tabs, apiKey);
  } catch (e) {
    Log.tidy.error("Tidy run failed.", e);
    const reason = e instanceof Error ? e.message : String(e);
    notify(`Tidy failed: ${reason}`, { isError: true });
  } finally {
    running = false;
    if (isCurrentLoad()) {
      setBusy(false);
    }
  }
};
