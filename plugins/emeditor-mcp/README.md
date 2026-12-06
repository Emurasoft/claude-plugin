# EmEditor

Claude Code plugin that connects to a running EmEditor and exposes the editor's tools: read, search, and edit documents, open and save files, use CSV tools, and run macros.

## Requirements

- EmEditor is running, with **Enable MCP Server** on under **Customize > AI Options**.
- `emeditor-mcp.exe` available on PATH or in the `Emurasoft.EmEditor64*` Appx package folder.
- If EmEditor runs elevated, Claude Code must run elevated too; the named pipe refuses a lower integrity level.

See [CLAUDE.md](https://github.com/Emurasoft/claude-plugin/blob/main/CLAUDE.md) for installation and for how the launcher finds `emeditor-mcp.exe`.

## Tool annotations

MCP tools can carry annotations which are hints about a tool's behavior.

| Annotation | Default | Meaning |
| --- | --- | --- |
| `readOnlyHint` | `false` | The tool does not create or modify files or the environment. |
| `destructiveHint` | `true` | The tool may modify or remove files. If `false`, updates are additive only. Meaningful only when `readOnlyHint` is `false`. |
| `idempotentHint` | `false` | Calling the tool repeatedly with the same arguments has no additional effect. Meaningful only when `readOnlyHint` is `false`. |
| `openWorldHint` | `true` | The tool may interact with an open world of external entities rather than a closed set. Only `RunMacro` uses this hint, because a macro can call external tools. |

## License

MIT. See [LICENSE](https://github.com/Emurasoft/claude-plugin/blob/main/LICENSE).
