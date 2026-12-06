# EmEditor plugins for Claude Code

Claude Code plugins from Emurasoft for working with EmEditor.

| Plugin | What it does | Requirements |
| --- | --- | --- |
| [emeditor-help-pages](https://github.com/Emurasoft/claude-plugin/blob/main/plugins/emeditor-help-pages/README.md) | Searches and reads the EmEditor help pages at https://help.emeditor.com. | None; connects to a remote server. |
| [emeditor-mcp](https://github.com/Emurasoft/claude-plugin/blob/main/plugins/emeditor-mcp/README.md) | Controls EmEditor: reads, searches, and edits documents, opens and saves files, and runs macros. | Windows x64, and EmEditor running with MCP enabled. |

See [CLAUDE.md](https://github.com/Emurasoft/claude-plugin/blob/main/CLAUDE.md) for repository details.

## Installation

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

If you previously added the help-pages server manually with `claude mcp add`, remove that entry first with `claude mcp remove emeditor-help-pages`. The plugin registers the same endpoint under different tool names, so otherwise you run two copies of the same server.

## License

MIT. See [LICENSE](https://github.com/Emurasoft/claude-plugin/blob/main/LICENSE).
