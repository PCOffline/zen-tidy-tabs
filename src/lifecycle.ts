import { win } from "./env.ts";
import { Log } from "./logger.ts";

type Disposer = () => void;

const disposers: Disposer[] = [];

/**
 * Register cleanup for anything that outlives a call: listeners, observers,
 * timers, injected nodes. It runs when the script is next evaluated in this
 * window (RELOAD-1), most recent first.
 */
export const onTeardown = (dispose: Disposer): void => {
  disposers.push(dispose);
};

const teardown = (): void => {
  for (const dispose of disposers.splice(0).reverse()) {
    try {
      dispose();
    } catch (e) {
      Log.init.warn("A teardown step failed; continuing.", e);
    }
  }
};

/** False once the script has been evaluated again in this window (RELOAD-2). */
export const isCurrentLoad = (): boolean =>
  win.__zenTidyTabsTeardown === teardown;

/** Tear down the previous load, if any, and take its place. */
export const beginLoad = (): void => {
  win.__zenTidyTabsTeardown?.();
  win.__zenTidyTabsTeardown = teardown;
};
