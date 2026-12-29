import { By, type WebElement } from "selenium-webdriver";
import type * as firefox from "selenium-webdriver/firefox.js";

/**
 * A function run inside the browser process. It is serialized, so it must be
 * self-contained: only its parameters and browser globals are in scope.
 */
type InjectedFn<A extends unknown[], R> = (...args: A) => R;

/** Whether a gesture used real input or fell back to dispatched DOM events. */
export type InteractionKind = "native" | "dispatched";

/**
 * Zen's chrome window: script execution, waiting and native input. The page
 * objects in `pages/` are built on this and nothing else.
 */
export class Chrome {
  readonly driver: firefox.Driver;

  /**
   * Headless Zen reports its chrome elements as not displayed, so native clicks
   * throw and pointer actions silently miss. Gestures then dispatch DOM events.
   */
  readonly isHeadless = process.env.ZEN_HEADLESS === "1";

  constructor(driver: firefox.Driver) {
    this.driver = driver;
  }

  /** Run a self-contained function, or raw script text, in the chrome window. */
  exec<R, A extends unknown[]>(fn: InjectedFn<A, R>, ...args: A): Promise<R>;
  exec<R = unknown>(script: string): Promise<R>;
  exec<R>(
    script: string | InjectedFn<unknown[], R>,
    ...args: unknown[]
  ): Promise<R> {
    return this.driver.executeScript<R>(script, ...args);
  }

  find(css: string): Promise<WebElement> {
    return this.driver.findElement(By.css(css));
  }

  actions() {
    return this.driver.actions({ async: true });
  }

  /** Poll until `condition` holds; fail with `failure` if it never does. */
  async waitUntil(
    condition: () => Promise<boolean>,
    failure: string,
    timeoutMs = 5_000,
  ): Promise<void> {
    await this.driver.wait(condition, timeoutMs, failure, 100);
  }

  /** Like {@link waitUntil}, but resolves to whether it happened. */
  async happens(
    condition: () => Promise<boolean>,
    timeoutMs = 1_500,
  ): Promise<boolean> {
    try {
      await this.waitUntil(condition, "did not happen", timeoutMs);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Try a gesture with real input. Marionette's pointer actions can resolve
   * without reaching a XUL element, so pass `tookEffect` where that matters.
   */
  async tryNative(
    gesture: () => Promise<unknown>,
    tookEffect?: () => Promise<boolean>,
  ): Promise<boolean> {
    if (this.isHeadless) {
      return false;
    }
    try {
      await gesture();
    } catch {
      return false;
    }
    return tookEffect ? await this.happens(tookEffect) : true;
  }

  /** Raise the window so real pointer input lands. */
  async focusWindow(): Promise<void> {
    await this.exec(() => window.focus());
  }
}
