import type { Chrome, InteractionKind } from "../chrome";
import { selectors as S } from "../selectors";

/** Where the Tidy control ended up relative to Zen's Clear control. */
export interface ControlPlacement {
  exists: boolean;
  isTwin?: boolean;
  hasClear?: boolean;
  sameParentAsClear?: boolean | null;
  immediatelyBeforeClear?: boolean | null;
  inActiveSection?: boolean;
}

/** The "🧹 Tidy" control (SPEC §1). */
export class ControlPage {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  exists(): Promise<boolean> {
    return this.chrome.exec(
      (id: string) => !!document.getElementById(id),
      S.controlId,
    );
  }

  async waitForMount(): Promise<void> {
    await this.chrome.waitUntil(
      async () => (await this.exists()) || (await this.nudge()),
      "Tidy control never mounted",
      15_000,
    );
  }

  /** Remount, and hover so the script can notice a Clear control. */
  private nudge(): Promise<boolean> {
    return this.chrome.exec(() => {
      window.zenTidyTabs?.mount();
      document.documentElement.dispatchEvent(
        new MouseEvent("mouseover", { bubbles: true }),
      );
      return false;
    });
  }

  placement(): Promise<ControlPlacement> {
    return this.chrome.exec((id: string): ControlPlacement => {
      const control = document.getElementById(id);
      if (!control) {
        return { exists: false };
      }
      // An independent copy of the script's own rule for finding Clear: exact
      // label or text, or text that is painted by a pseudo-element.
      const isClear = (el: Element): boolean => {
        const says = (text: string | null) =>
          (text ?? "").trim().toLowerCase() === "clear";
        if (says(el.getAttribute("label")) || says(el.textContent)) {
          return true;
        }
        return (
          el.children.length === 0 &&
          ["::before", "::after"].some((pseudo) =>
            /clear/i.test(window.getComputedStyle(el, pseudo).content),
          )
        );
      };
      const candidates = document.querySelectorAll(
        "toolbarbutton, button, label, span, hbox, vbox, toolbaritem, div, image, [label], [tooltiptext]",
      );
      const clear = [...candidates].find((el) => el !== control && isClear(el));
      return {
        exists: true,
        isTwin: control.dataset.twin === "1",
        hasClear: !!clear,
        sameParentAsClear: clear
          ? control.parentElement === clear.parentElement
          : null,
        immediatelyBeforeClear: clear
          ? control.nextElementSibling === clear
          : null,
        inActiveSection: !!control.closest(".zen-workspace-tabs-section"),
      };
    }, S.controlId);
  }

  /** The control's text and inline `pointer-events` (CONTROL-4). */
  busyState(): Promise<{ label: string; pointerEvents: string }> {
    return this.chrome.exec((id: string) => {
      const el = document.getElementById(id);
      return {
        label: (el?.textContent ?? "").trim(),
        pointerEvents: el?.style.pointerEvents ?? "",
      };
    }, S.controlId);
  }

  async click(): Promise<InteractionKind> {
    await this.waitForMount();
    const el = await this.chrome.find(`#${S.controlId}`);
    const native = await this.chrome.tryNative(async () => {
      await this.chrome.actions().move({ origin: el }).pause(50).perform();
      await el.click();
    });
    if (native) {
      return "native";
    }
    await this.chrome.exec((id: string) => {
      document.getElementById(id)?.click();
    }, S.controlId);
    return "dispatched";
  }

  async rightClick(): Promise<InteractionKind> {
    await this.waitForMount();
    const el = await this.chrome.find(`#${S.controlId}`);
    const native = await this.chrome.tryNative(
      async () => {
        // The control takes pointer input only while its separator is hovered.
        await this.chrome.actions().move({ origin: el }).pause(50).perform();
        await this.chrome.actions().contextClick(el).perform();
      },
      () =>
        this.chrome.exec(
          (id: string) => !!document.getElementById(id),
          S.overlayId,
        ),
    );
    if (native) {
      return "native";
    }
    await this.chrome.exec((id: string) => {
      // With only the startup tab open Zen hides the separator, so a native
      // press opens a toolbar menu, which would swallow every later keystroke.
      for (const menu of document.querySelectorAll<
        Element & { state?: string; hidePopup?(): void }
      >("menupopup")) {
        if (menu.state === "open" || menu.state === "showing") {
          menu.hidePopup?.();
        }
      }
      document
        .getElementById(id)
        ?.dispatchEvent(
          new MouseEvent("contextmenu", { bubbles: true, cancelable: true }),
        );
    }, S.controlId);
    return "dispatched";
  }

  /**
   * What Zen's own first-match lookup of its Clear control finds in the active
   * workspace (CONTROL-6).
   */
  clearLookup(): Promise<{
    hasClear: boolean;
    tidyHasClearClass: boolean;
    firstMatchIsTidy: boolean;
  }> {
    return this.chrome.exec(
      (controlId: string, clearClass: string) => {
        const scope = gZenWorkspaces.activeWorkspaceElement ?? document;
        const control = document.getElementById(controlId);
        const firstMatch = scope.querySelector(`.${clearClass}`);
        return {
          hasClear: !!firstMatch,
          tidyHasClearClass: !!control?.classList.contains(clearClass),
          firstMatchIsTidy: !!firstMatch && firstMatch === control,
        };
      },
      S.controlId,
      S.clearControlClass,
    );
  }

  /** Whether the control sits in the active workspace (CONTROL-7). */
  isInActiveWorkspace(): Promise<boolean> {
    return this.chrome.exec(
      (id: string) =>
        gZenWorkspaces.activeWorkspaceElement?.contains(
          document.getElementById(id),
        ) ?? false,
      S.controlId,
    );
  }

  async waitInActiveWorkspace(): Promise<void> {
    await this.chrome.waitUntil(
      async () => (await this.isInActiveWorkspace()) || (await this.nudge()),
      "Tidy control never appeared in the active workspace",
      15_000,
    );
  }
}
