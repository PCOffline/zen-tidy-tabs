import { doc } from "../env.ts";

/** Builders for the modal's HTML elements. */
export const make = {
  el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string,
    text = "",
  ): HTMLElementTagNameMap[K] {
    const node = doc.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  },

  field(labelText: string, control: HTMLElement): HTMLElement {
    const field = make.el("div", "zen-tidy-tabs-field");
    field.append(make.el("label", "zen-tidy-tabs-label", labelText), control);
    return field;
  },

  input(
    value: string,
    { type = "text", placeholder = "" } = {},
  ): HTMLInputElement {
    const input = make.el("input", "zen-tidy-tabs-input");
    input.type = type;
    input.value = value;
    input.placeholder = placeholder;
    return input;
  },

  button(
    text: string,
    variant: "primary" | "ghost",
    onClick: () => void,
  ): HTMLButtonElement {
    const button = make.el("button", `zen-tidy-tabs-btn ${variant}`, text);
    button.addEventListener("click", onClick);
    return button;
  },

  /** A row of mutually exclusive options. */
  segmented<T extends string>(
    options: readonly (readonly [value: T, text: string])[],
    initial: T,
    onChange?: (value: T) => void,
  ): { el: HTMLElement; value: () => T } {
    let current = initial;
    const el = make.el("div", "zen-tidy-tabs-segment");
    const buttons = options.map(([value, text]) => {
      const button = make.el("button", "zen-tidy-tabs-seg", text);
      button.addEventListener("click", () => {
        select(value);
        onChange?.(value);
      });
      return { value, button };
    });
    const select = (value: T) => {
      current = value;
      for (const option of buttons) {
        option.button.classList.toggle("active", option.value === value);
      }
    };
    select(initial);
    el.append(...buttons.map(({ button }) => button));
    return { el, value: () => current };
  },
};
