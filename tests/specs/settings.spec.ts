import { expect, test } from "../src/fixtures";

test.describe("Settings", () => {
  // CONTROL-5, SETTINGS-1, SETTINGS-2
  test("right-clicking the button opens the Zen Tidy Tabs configuration", async ({
    zen,
  }) => {
    await zen.settings.open();

    expect(await zen.settings.title()).toBe("Zen Tidy Tabs Settings");
    expect(await zen.settings.values()).toEqual({
      apiKey: await zen.prefs.read("apiKey"),
      model: "",
    });
    expect(await zen.settings.choices()).toEqual(["Colored", "Detailed"]);
  });

  // SETTINGS-2, SETTINGS-3, SETTINGS-4
  test("saved settings persist and are reflected when reopened", async ({
    zen,
  }) => {
    const values = { apiKey: "sk-or-v1-persist-me", model: "acme/model" };
    await zen.settings.open();
    await zen.settings.fill(values);
    await zen.settings.choose("Text only");
    await zen.settings.choose("Minimal");
    await zen.settings.save();
    await zen.settings.waitForClosed();

    expect(await zen.notifications.text()).toBe("Settings saved.");
    expect(await zen.prefs.read("apiKey")).toBe(values.apiKey);
    expect(await zen.prefs.read("model")).toBe(values.model);
    expect(await zen.prefs.read("labelStyle")).toBe("text");
    expect(await zen.prefs.read("urlMode")).toBe("minimal");

    await zen.settings.open();
    expect(await zen.settings.values()).toEqual(values);
    expect(await zen.settings.choices()).toEqual(["Text only", "Minimal"]);
  });

  // PREFS-2
  test("a blank model means the default model", async ({ zen }) => {
    await zen.settings.open();
    expect((await zen.settings.values()).model).toBe("");
    await zen.settings.save();
    expect(await zen.prefs.read("model")).toBe("");

    await zen.tabs.open(3);
    await zen.tidy({ groups: [{ name: "Anything", tabs: [0, 1, 2] }] });
    expect((await zen.model.lastRequest()).model).toBe("openai/gpt-4o-mini");
  });

  // SETTINGS-3
  test("closing the settings modal without saving discards changes", async ({
    zen,
  }) => {
    const saved = await zen.prefs.read("apiKey");
    const waysOut: [string, () => Promise<void>][] = [
      ["Cancel", () => zen.settings.cancel()],
      ["✕", () => zen.settings.clickClose()],
      ["Escape", () => zen.settings.pressEscape()],
      ["a click outside", () => zen.settings.clickOutside()],
    ];
    for (const [name, leave] of waysOut) {
      await zen.settings.open();
      await zen.settings.fill({ apiKey: "sk-or-v1-never-saved" });
      await leave();
      await zen.settings.waitForClosed();
      expect(await zen.prefs.read("apiKey"), name).toBe(saved);
    }
  });

  // SETTINGS-3
  test("focus stays trapped inside the open settings modal", async ({
    zen,
  }) => {
    await zen.settings.open();
    expect(await zen.settings.focusTrap()).toEqual({
      forward: true,
      backward: true,
    });
  });

  // SETTINGS-5
  test("the key-help link is keyboard-reachable and opens the keys page", async ({
    zen,
  }) => {
    const keysPage = "https://openrouter.ai/keys";
    await zen.settings.open();

    expect(await zen.settings.keyLinkHref()).toBe(keysPage);
    expect(await zen.settings.pressSpaceOnKeyLink()).toBe(keysPage);
    await zen.settings.waitForClosed();
  });

  // SETTINGS-6
  test("the privacy note reflects the selected url mode", async ({ zen }) => {
    await zen.settings.open();
    const notes: [string, string][] = [
      ["Compact", "The tab's title and hostname are sent to the AI."],
      ["Minimal", "Only the tab's title is sent to the AI."],
      [
        "Detailed",
        "The tab's title and address (without the query string) are sent to the AI.",
      ],
    ];
    for (const [option, note] of notes) {
      await zen.settings.choose(option);
      expect(await zen.settings.privacyNotes()).toEqual([note]);
    }
  });
});
