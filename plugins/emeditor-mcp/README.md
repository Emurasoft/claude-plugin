# EmEditor

Claude Code plugin that connects to EmEditor and exposes the editor's tools: read, search, and edit documents, open and save files, use CSV tools, and run macros. EmEditor can be opened from the session with the `StartEmEditor` tool, or opened normally before using the editor tools.

## Requirements

- Windows x64 or macOS, with EmEditor installed. EmEditor may be closed; the session offers a `StartEmEditor` tool that opens it on request.
- EmEditor with **Enable MCP Server** on under **Customize > AI Options**. **Enable AI** must also be on; the MCP option is unavailable when it is off.
- The launcher must find EmEditor. On Windows it starts `EmEditor.exe /mcp`: the MSIX package provides it as an app execution alias in `%LOCALAPPDATA%\Microsoft\WindowsApps`, and other installs put `EmEditor.exe` on PATH. On macOS the launcher needs the helper inside `EmEditor.app`, and the app must be in `/Applications` or `~/Applications`.
- If EmEditor runs elevated, Claude Code must run elevated too; the named pipe refuses a lower integrity level.

On macOS, to use a helper the launcher would not find, such as a development build or an app kept elsewhere, set `EMEDITOR_SHIM` to its full path. The override is authoritative: a path that does not exist is an error rather than a reason to look elsewhere.

See [CLAUDE.md](https://github.com/Emurasoft/claude-plugin/blob/main/CLAUDE.md) for installation and for how the launcher finds the helper on each system.

## Troubleshooting

- `EmEditor.app was not found. Install EmEditor for macOS, or set EMEDITOR_SHIM to the emeditor-mcp helper inside it.` means the app is outside `/Applications` and `~/Applications`. Move it there, or set `EMEDITOR_SHIM`.
- If `/mcp` reports a permission error for `bin/emeditor-mcp`, the plugin was copied without the launcher's executable bit. Run `chmod +x` on that file.

## Tool annotations

MCP tools can carry annotations which are hints about a tool's behavior.

| Annotation | Default | Meaning |
| --- | --- | --- |
| `readOnlyHint` | `false` | The tool does not create or modify files or the environment. |
| `destructiveHint` | `true` | The tool may modify or remove files. If `false`, updates are additive only. Meaningful only when `readOnlyHint` is `false`. |
| `idempotentHint` | `false` | Calling the tool repeatedly with the same arguments has no additional effect. Meaningful only when `readOnlyHint` is `false`. |
| `openWorldHint` | `true` | The tool may interact with an open world of external entities rather than a closed set. Only `RunMacro` uses this hint, because a macro can call external tools. |
