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

Windows-only stdio server that connects Claude Code to EmEditor. `scripts/launch.cmd` finds `emeditor-mcp.exe` on PATH, then in an `Emurasoft.EmEditor64*` Appx package, where a short inline PowerShell command runs `Get-AppxPackage`; `-Command` is not subject to ExecutionPolicy, so the launcher works on machines that refuse `-ExecutionPolicy Bypass` and needs no `.ps1` file. It runs `emeditor-mcp start-emeditor` to open EmEditor when it is closed, then runs the shim, which relays JSON-RPC to EmEditor over a named pipe. No binary is bundled in this repo and there is no environment override.

Requirements: Windows x64, EmEditor with **Enable MCP Server** on under **Customize > AI Options**. The launcher starts EmEditor if it is closed; when the editor's MCP server is off, the start call waits 10 seconds and the session continues without the editor's tools. An elevated EmEditor requires an elevated Claude Code, because the named pipe refuses a lower integrity level.

The server key is `emeditor`, so the tools are named `mcp__plugin_emeditor-mcp_emeditor__<Tool>`.

## Validation

- Parse the manifests: `Get-ChildItem -Recurse -Filter *.json | ForEach-Object { Get-Content -Raw $_ | ConvertFrom-Json }`
- Validate the marketplace: `claude plugin validate .`
- Smoke-test the launcher with the dev build on PATH (`$env:PATH = 'x64\Debug;' + $env:PATH`): keep a client's stdin open on `cmd /c plugins\emeditor-mcp\scripts\launch.cmd`, send an `initialize` line, and read the reply. The launcher opens EmEditor first, so the reply is the editor's own handshake when its MCP pipe is listening and the shim's local handshake when it is not. A pipe that closes stdin at once gets no reply, because the shim ends on end of input without answering.

PATH changes made while a Claude Code session is running do not reach it; restart the session.

## Conventions

- When information would otherwise appear in both a README and this file, keep it here and link to it from the README.
