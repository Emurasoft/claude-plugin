# claude-plugin

This repo is the Claude Code marketplace `emurasoft`, published from `Emurasoft/claude-plugin`. It hosts Emurasoft's Claude Code plugins.

## Repository layout

- `.claude-plugin/marketplace.json` holds the marketplace. Its `plugins` array lists every plugin and points each `source` at `./plugins/<name>`.
- `plugins/<name>/.claude-plugin/plugin.json` is the plugin manifest.
- `plugins/<name>/.mcp.json` declares the plugin's MCP servers, when it has any.

Plugin IDs are `<plugin>@emurasoft`. Manifests carry no `version`; Claude Code derives the version from the source commit, so every commit is installable. Ignore the `version` warning from `claude plugin validate .`: it is expected, and adding a `version` would stop new commits from being picked up as updates.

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

## Plugins

### emeditor-help-pages

Remote HTTP MCP server `help` at https://help.emeditor.com/mcp. No authentication is required. The tools are `mcp__plugin_emeditor-help-pages_help__search` and `mcp__plugin_emeditor-help-pages_help__read_page`.

### emeditor-mcp

Stdio server that connects Claude Code to EmEditor on Windows and macOS. The plugin ships no binary. `.mcp.json` runs `${CLAUDE_PLUGIN_ROOT}/bin/emeditor-mcp`, a path with no extension that resolves to `bin/emeditor-mcp.cmd` on Windows through `PATHEXT` and to the POSIX launcher `bin/emeditor-mcp` on macOS. The Windows launcher finds EmEditor and runs `EmEditor.exe /mcp`, which starts the shim as the relay. The macOS launcher finds the shim and runs it directly. Neither launcher opens the editor: while EmEditor is closed, the shim answers the session itself with its cached tool list plus `StartEmEditor`, which opens the editor when the model calls it.

The shim must run from where EmEditor installed it, because the start path used by both `start-emeditor` and `StartEmEditor` finds the editor by the shim's own location: on Windows it starts `EmEditor.exe` beside the shim or the MSIX app execution alias, and on macOS it walks up to the `EmEditor.app` that contains it. A copy of the shim in the plugin cache would relay to a running editor but could not open a closed one, which is why the plugin ships launchers only.

The Windows launcher runs `EmEditor.exe /mcp` and never runs the shim directly. For a packaged install it finds the per-family app execution alias under `%LOCALAPPDATA%\Microsoft\WindowsApps`; for a normal installer or portable install it finds `EmEditor.exe` on PATH. `EmEditor.exe` finds the shim beside itself and waits for it. The macOS launcher looks for `EmEditor.app/Contents/Helpers/emeditor-mcp` in `/Applications`, then in `$HOME/Applications`, and runs it with `exec`. It needs its own executable bit, which a marketplace clone keeps because git stores the file as 755.

`EMEDITOR_SHIM` overrides the helper path on macOS. The override is authoritative: a path that is missing, or that names a directory, is an error rather than a reason to look elsewhere.

Requirements: Windows x64 or macOS, and EmEditor with **Enable MCP Server** on under **Customize > AI Options** (**Enable AI** must also be on; the MCP option is unavailable when it is off). The launcher starts only the relay. EmEditor opens when the user opens it or the model calls `StartEmEditor`; while the editor is closed, tool calls fail with an ordinary tool error and the session stays connected. An elevated EmEditor requires an elevated Claude Code, because the named pipe refuses a lower integrity level.

The server key is `emeditor`, so the tools are named `mcp__plugin_emeditor-mcp_emeditor__<Tool>`.

## Validation

- Parse the manifests: `Get-ChildItem -Recurse -Filter *.json | ForEach-Object { Get-Content -Raw $_ | ConvertFrom-Json }`
- Validate the marketplace: `claude plugin validate .`
- Smoke-test the launcher with the dev build on PATH (`$env:PATH = 'x64\Debug;' + $env:PATH`): keep a client's stdin open on `cmd /c plugins\emeditor-mcp\bin\emeditor-mcp.cmd`, send an `initialize` line, and read the reply. The launcher runs `EmEditor.exe /mcp`, which opens no editor window, so the reply is the editor's own handshake when its MCP pipe is already listening and the shim's local handshake when it is not. A pipe that closes stdin at once gets no reply, because the shim ends on end of input without answering.
- Run the launcher smoke test on the current system: `node .github/scripts/launcher-smoke-test.js`. It stands a stub EmEditor in for the editor and checks discovery, stdout, and exit codes. `.github/workflows/smoke-test-launchers.yml` runs it on Windows and macOS.

PATH changes made while a Claude Code session is running do not reach it; restart the session.

## Conventions

- When information would otherwise appear in both a README and this file, keep it here and link to it from the README.
