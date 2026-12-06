# EmEditor

Claude Code plugin that connects to a running EmEditor and exposes the editor's tools: read, search, and edit documents, open and save files, use CSV tools, and run macros.

## Requirements

- Windows x64.
- EmEditor running, with **Enable MCP Server** on under **Customize > AI Options**.
- `emeditor-mcp.exe` available on PATH or in the `Emurasoft.EmEditor64*` Appx package folder.
- If EmEditor runs elevated, Claude Code must run elevated too; the named pipe refuses a lower integrity level.

See [CLAUDE.md](../../CLAUDE.md) for installation and for how the launcher finds `emeditor-mcp.exe`.

## Tools

Every tool takes `timeoutSeconds` (default 60; `RunMacro` defaults to 600). Tools not marked read-only modify the document.

| Tool | Description |
| --- | --- |
| `mcp__plugin_emeditor-mcp_emeditor__Find` | Finds text in a document and returns a match count and a page of matches. Read-only. |
| `mcp__plugin_emeditor-mcp_emeditor__GetLinesRange` | Reads lines from a document within a character budget. Read-only. |
| `mcp__plugin_emeditor-mcp_emeditor__GetText` | Alias of `GetLinesRange`. Read-only. |
| `mcp__plugin_emeditor-mcp_emeditor__GetLinesCount` | Reports the document's logical line count. Read-only. |
| `mcp__plugin_emeditor-mcp_emeditor__GetDocumentInfo` | Reports the document's path, kind, flags, encoding, CSV mode, and file details. Read-only. |
| `mcp__plugin_emeditor-mcp_emeditor__GetSelText` | Returns the selected text of the active document. Read-only. |
| `mcp__plugin_emeditor-mcp_emeditor__Overwrite` | Writes a string at the caret, replacing the selection or the text that follows. |
| `mcp__plugin_emeditor-mcp_emeditor__Replace` | Replaces matches of a string and reports the match count. |
| `mcp__plugin_emeditor-mcp_emeditor__ReplaceDocumentText` | Replaces the entire text of a document. |
| `mcp__plugin_emeditor-mcp_emeditor__SetCaretPos` | Moves the caret of the active document. |
| `mcp__plugin_emeditor-mcp_emeditor__SelectCell` | Selects a CSV cell in Cell Mode. |
| `mcp__plugin_emeditor-mcp_emeditor__Filter` | Filters a document to the lines matching a string, changing only the view. |
| `mcp__plugin_emeditor-mcp_emeditor__FindInFiles` | Searches files and writes the matches into a results document. |
| `mcp__plugin_emeditor-mcp_emeditor__OpenDocument` | Opens one or more paths. |
| `mcp__plugin_emeditor-mcp_emeditor__SaveDocument` | Saves the active document. |
| `mcp__plugin_emeditor-mcp_emeditor__CloseDocument` | Closes a document, optionally forcing unsaved changes. |
| `mcp__plugin_emeditor-mcp_emeditor__EditTemp` | Opens a new temporary document. |
| `mcp__plugin_emeditor-mcp_emeditor__RunMacro` | Runs a macro from a file or an inline script. |
| `mcp__plugin_emeditor-mcp_emeditor__SetCsvMode` | Switches a document to a CSV format or back to Normal. |

## Tool annotations

MCP tools can carry annotations: optional hints about a tool's behavior. The [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28/schema#toolannotations) defines these fields:

| Annotation | Default | Meaning |
| --- | --- | --- |
| `readOnlyHint` | `false` | The tool does not create or modify files or the environment. |
| `destructiveHint` | `true` | The tool may modify or remove files. If `false`, updates are additive only. Meaningful only when `readOnlyHint` is `false`. |
| `idempotentHint` | `false` | Calling the tool repeatedly with the same arguments has no additional effect. Meaningful only when `readOnlyHint` is `false`. |
| `openWorldHint` | `true` | The tool may interact with an open world of external entities rather than a closed set. Only `RunMacro` uses this hint, because a macro can call external tools. |

Annotations are hints, not guarantees. A server may omit any of them, in which case the default applies, and clients should not treat them as security controls.

## License

MIT. See [LICENSE](../../LICENSE).
