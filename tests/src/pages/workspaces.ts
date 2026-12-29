import type { Chrome } from "../chrome";

/** Zen's workspaces. */
export class WorkspacesPage {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  activeId(): Promise<string> {
    return this.chrome.exec(() => gZenWorkspaces.activeWorkspace);
  }

  /** Create a workspace, which Zen switches to. Resolves to its id. */
  async create(name: string): Promise<string> {
    return await this.chrome.exec(async (wanted: string) => {
      const workspace = await gZenWorkspaces.createAndSaveWorkspace(wanted);
      return workspace.uuid;
    }, name);
  }

  async switchTo(id: string): Promise<void> {
    await this.chrome.exec(async (uuid: string) => {
      await gZenWorkspaces.changeWorkspaceWithID(uuid);
    }, id);
  }

  async remove(id: string): Promise<void> {
    await this.chrome.exec(async (uuid: string) => {
      await gZenWorkspaces.removeWorkspace(uuid);
    }, id);
  }
}
