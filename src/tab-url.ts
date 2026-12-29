import { CONFIG } from "./config.ts";
import type { UrlMode } from "./prefs.ts";

/** What the model may see of a tab's address (TIDY-5); "" means nothing. */
export const formatTabUrl = (spec: string, mode: UrlMode): string => {
  if (!spec || mode === "minimal") {
    return "";
  }
  if (mode === "compact") {
    return URL.parse(spec)?.hostname ?? "";
  }
  return spec
    .replace(/[?#].*$/s, "")
    .replace(/^([\w+.-]+:\/\/)[^/]*@/, "$1")
    .slice(0, CONFIG.snapshot.urlMax);
};
