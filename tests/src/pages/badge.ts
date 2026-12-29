import { Key, type WebElement } from "selenium-webdriver";
import type { Chrome, InteractionKind } from "../chrome";
import { groupSelector, selectors as S } from "../selectors";

interface MouseSpec {
  type: string;
  button: number;
}

const LEFT_CLICK: MouseSpec[] = [{ type: "click", button: 0 }];

/**
 * What Gecko fires for a real right click on a XUL element. That includes a
 * `click` with button 2, which a contextmenu-only imitation would hide.
 */
const RIGHT_CLICK: MouseSpec[] = [
  { type: "mousedown", button: 2 },
  { type: "contextmenu", button: 2 },
  { type: "mouseup", button: 2 },
  { type: "click", button: 2 },
];

/** A group's label and the inline rename that stands in for it (SPEC §3). */
export class BadgePage {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  // ---- gestures on the label ---------------------------------------------

  async click(label: string): Promise<InteractionKind> {
    const el = await this.element(label);
    return await this.gesture(label, () => el.click(), LEFT_CLICK);
  }

  async doubleClick(label: string): Promise<InteractionKind> {
    const el = await this.element(label);
    return await this.gesture(
      label,
      () => this.chrome.actions().doubleClick(el).perform(),
      [...LEFT_CLICK, ...LEFT_CLICK],
    );
  }

  /**
   * Right-click the label. Resolves to whether that wrongly put an inline
   * input in the DOM, checked in the same call as the gesture: the native
   * panel opens a tick later and would remove the evidence.
   */
  async rightClick(label: string): Promise<boolean> {
    return await this.dispatch(label, RIGHT_CLICK);
  }

  async spamClick(label: string, times: number): Promise<void> {
    await this.dispatch(
      label,
      Array.from({ length: times }, () => LEFT_CLICK).flat(),
    );
  }

  /** `times` clicks, alternating left and right. */
  async alternateClicks(label: string, times: number): Promise<void> {
    await this.dispatch(
      label,
      Array.from({ length: times }, (_, i) =>
        i % 2 === 0 ? LEFT_CLICK : RIGHT_CLICK,
      ).flat(),
    );
  }

  /** Click the label and wait for the rename to open. */
  async startRename(label: string): Promise<void> {
    await this.click(label);
    await this.waitForEditing(label);
  }

  // ---- the inline rename -------------------------------------------------

  /** Whether the rename is open and holds focus. */
  isEditing(label: string): Promise<boolean> {
    return this.chrome.exec((selector: string) => {
      const input = document.querySelector(selector);
      return !!input && document.activeElement === input;
    }, this.inputIn(label));
  }

  async waitForEditing(label: string): Promise<void> {
    await this.chrome.waitUntil(
      () => this.isEditing(label),
      `badge "${label}" did not enter inline-edit mode`,
    );
  }

  async waitForNotEditing(label: string): Promise<void> {
    await this.chrome.waitUntil(
      async () => !(await this.isEditing(label)),
      `badge "${label}" did not leave inline-edit mode`,
    );
  }

  /** Whether the input is in the DOM at all, focused or not. */
  hasInput(label: string): Promise<boolean> {
    return this.chrome.exec(
      (selector: string) => !!document.querySelector(selector),
      this.inputIn(label),
    );
  }

  /** Whether the group's own label is hidden behind a rename. */
  isLabelHidden(label: string): Promise<boolean> {
    return this.chrome.exec(
      (selector: string, editingClass: string) => {
        const el = document.querySelector(selector);
        return (
          !el ||
          el.classList.contains(editingClass) ||
          window.getComputedStyle(el).display === "none"
        );
      },
      `${groupSelector(label)} ${S.groupLabel}`,
      S.editingLabelClass,
    );
  }

  /** Replace the input's text, firing `input` but not committing. */
  async setText(label: string, text: string): Promise<void> {
    await this.chrome.exec(
      (selector: string, value: string) => {
        const input = document.querySelector<HTMLInputElement>(selector);
        if (!input) {
          throw new Error("no inline rename is open");
        }
        input.focus();
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      },
      this.inputIn(label),
      text,
    );
  }

  /** Replace the text and press Enter. */
  async commit(label: string, newName: string): Promise<void> {
    await this.setText(label, newName);
    await this.press(label, "Enter");
  }

  /** Replace the text and press Escape. */
  async cancel(label: string, typed: string): Promise<void> {
    await this.setText(label, typed);
    await this.press(label, "Escape");
  }

  /** Click the input itself, as the second half of a double click does. */
  clickInput(label: string): Promise<void> {
    return this.mouseOnInput(label, "click");
  }

  rightClickInput(label: string): Promise<void> {
    return this.mouseOnInput(label, "contextmenu");
  }

  /** Width in px of the input, and of the tab strip around it (BADGE-2). */
  widths(label: string): Promise<{ input: number; strip: number }> {
    return this.chrome.exec((selector: string) => {
      const width = (css: string) =>
        document.querySelector(css)?.getBoundingClientRect().width ?? 0;
      return { input: width(selector), strip: width("#tabbrowser-tabs") };
    }, this.inputIn(label));
  }

  // ---- the window-drag override (BADGE-7) --------------------------------

  isRootMarked(): Promise<boolean> {
    return this.chrome.exec(
      (editingClass: string) =>
        document.documentElement.classList.contains(editingClass),
      S.editingRootClass,
    );
  }

  /**
   * Whether the stylesheet has the rule the root marker switches on. Gecko
   * doesn't report `-moz-window-dragging` as a computed style.
   */
  hasDragOverrideRule(): Promise<boolean> {
    return this.chrome.exec(
      (editingClass: string) =>
        [...document.querySelectorAll("style")].some((style) =>
          [
            editingClass,
            ".zen-workspace-empty-space",
            "-moz-window-dragging",
          ].every((part) => style.textContent?.includes(part)),
        ),
      S.editingRootClass,
    );
  }

  // ---- real input, headed only -------------------------------------------

  /** Click the label with the real pointer; no dispatched fallback. */
  async realClick(label: string): Promise<void> {
    await this.chrome.focusWindow();
    await (await this.element(label)).click();
  }

  /** Type into the open rename, replacing its selected text. */
  async realType(text: string): Promise<void> {
    await (await this.chrome.find(S.inlineInput)).sendKeys(text);
  }

  async realEnter(): Promise<void> {
    await this.realType(Key.ENTER);
  }

  /**
   * Click the tab strip's scrollbox with the real pointer. It isn't focusable,
   * so the input doesn't blur: only the script's own handler can end the edit.
   */
  async realClickAway(): Promise<void> {
    await this.chrome.focusWindow();
    await (await this.chrome.find("#tabbrowser-arrowscrollbox")).click();
  }

  // ------------------------------------------------------------------------

  private element(label: string): Promise<WebElement> {
    return this.chrome.find(`${groupSelector(label)} ${S.groupLabel}`);
  }

  private inputIn(label: string): string {
    return `${groupSelector(label)} ${S.inlineInput}`;
  }

  private async gesture(
    label: string,
    native: () => Promise<unknown>,
    fallback: MouseSpec[],
  ): Promise<InteractionKind> {
    if (await this.chrome.tryNative(native, () => this.isEditing(label))) {
      return "native";
    }
    await this.dispatch(label, fallback);
    return "dispatched";
  }

  /** Resolves to whether an inline input exists straight afterwards. */
  private dispatch(label: string, events: MouseSpec[]): Promise<boolean> {
    return this.chrome.exec(
      (
        group: string,
        labelSelector: string,
        input: string,
        specs: MouseSpec[],
      ) => {
        const target = document.querySelector(`${group} ${labelSelector}`);
        if (!target) {
          throw new Error(`no badge at ${group}`);
        }
        for (const { type, button } of specs) {
          target.dispatchEvent(
            new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              button,
              buttons: button === 2 ? 2 : 1,
            }),
          );
        }
        return !!document.querySelector(`${group} ${input}`);
      },
      groupSelector(label),
      S.groupLabel,
      S.inlineInput,
      events,
    );
  }

  private async press(label: string, key: string): Promise<void> {
    await this.chrome.exec(
      (selector: string, name: string) => {
        document.querySelector(selector)?.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: name,
            bubbles: true,
            cancelable: true,
          }),
        );
      },
      this.inputIn(label),
      key,
    );
  }

  private async mouseOnInput(label: string, type: string): Promise<void> {
    await this.chrome.exec(
      (selector: string, eventType: string) => {
        const input = document.querySelector(selector);
        if (!input) {
          throw new Error("no inline rename is open");
        }
        input.dispatchEvent(
          new MouseEvent(eventType, { bubbles: true, cancelable: true }),
        );
      },
      this.inputIn(label),
      type,
    );
  }
}
