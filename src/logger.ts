import { CONFIG } from "./config.ts";

type LogFn = (...args: unknown[]) => void;

interface Logger {
  info: LogFn;
  warn: LogFn;
  error: LogFn;
  /** Silent unless `CONFIG.debug` is on. */
  debug: LogFn;
}

const makeLogger = (stage: string): Logger => {
  const tag = `[Zen Tidy Tabs] [${stage}]`;
  return {
    info: (...args) => console.info(tag, ...args),
    warn: (...args) => console.warn(tag, ...args),
    error: (...args) => console.error(tag, ...args),
    debug: (...args) => {
      if (CONFIG.debug) {
        console.debug(tag, ...args);
      }
    },
  };
};

export const Log = {
  init: makeLogger("Initialization"),
  config: makeLogger("Config"),
  dom: makeLogger("DOM"),
  styles: makeLogger("Styles"),
  ai: makeLogger("AI"),
  groups: makeLogger("Groups"),
  tidy: makeLogger("Tidy"),
  user: makeLogger("User Interaction"),
  diagnose: makeLogger("Diagnostics"),
};
