# EmEditor plugins for Claude Code

Claude Code plugins from Emurasoft for working with EmEditor.

| Plugin | What it does | Requirements |
| --- | --- | --- |
| [emeditor-help-pages](https://github.com/Emurasoft/claude-plugin/blob/main/plugins/emeditor-help-pages/README.md) | Searches and reads the EmEditor help pages at https://help.emeditor.com. | None; connects to a remote server. |
| [emeditor-mcp](https://github.com/Emurasoft/claude-plugin/blob/main/plugins/emeditor-mcp/README.md) | Controls EmEditor: reads, searches, and edits documents, opens and saves files, uses CSV tools, and runs macros. | Windows x64 or macOS, and EmEditor with MCP enabled; the session can open it. |

See [CLAUDE.md](https://github.com/Emurasoft/claude-plugin/blob/main/CLAUDE.md) for repository details.

## Claude Code Installation

Add the marketplace once:

```text
claude plugin marketplace add Emurasoft/claude-plugin
```

Then install a plugin:

```text
claude plugin install emeditor-help-pages@emurasoft
claude plugin install emeditor-mcp@emurasoft
```

Start a new session, or run `/reload-plugins`, and check the server with `/mcp`.

## Claude desktop installation

1. Open Claude, then go to **Plugins**.
2. Click **Add** > **Add marketplace** and select **Add from a repository**.
3. Enter `Emurasoft/claude-plugin`. Optionally select **Sync automatically**. Click **Sync**.
4. Go back to the **Plugins** list. Click on **EmEditor** and click **Add**.
5. Click on **EmEditor Help Pages** and click **Finish Setup**. Click **Add** on the **help** connector. Confirm with the default connector settings. Click **Connect** on the **help** connector then click **Done**.

The plugin loads in Claude Code as `emeditor-help-pages@synced` the next time you start a session signed in to the same account.