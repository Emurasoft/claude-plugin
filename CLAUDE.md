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

If you previously added the help-pages server manually with `claude mcp add`, remove that entry first with `claude mcp remove emeditor-help-pages`. The plugin registers the same endpoint under different tool names, so otherwise you run two copies of the same server.

## Plugins

### emeditor-help-pages

Remote HTTP MCP server `help` at https://help.emeditor.com/mcp. No authentication is required. The tools are `mcp__plugin_emeditor-help-pages_help__search` and `mcp__plugin_emeditor-help-pages_help__read_page`.

### emeditor-mcp

Windows-only stdio server that connects Claude Code to a running EmEditor. `scripts/launch.cmd` finds `emeditor-mcp.exe` on PATH, then in an `Emurasoft.EmEditor64*` Appx package, and runs it; the shim relays JSON-RPC to EmEditor over a named pipe. No binary is bundled in this repo and there is no environment override.

Requirements: Windows x64, EmEditor running, and **Enable MCP Server** on under **Customize > AI Options**. An elevated EmEditor requires an elevated Claude Code, because the named pipe refuses a lower integrity level.

The server key is `emeditor`, so the tools are named `mcp__plugin_emeditor-mcp_emeditor__<Tool>`.

## Marketplace name

`Emurasoft/emeditor-help-mcp` also declares a marketplace named `emurasoft`. Only one marketplace with that name can be registered at a time, so remove the older one before adding this repo.

## Validation

- Parse the manifests: `Get-ChildItem -Recurse -Filter *.json | ForEach-Object { Get-Content -Raw $_ | ConvertFrom-Json }`
- Validate the marketplace: `claude plugin validate .`
- Smoke-test the launcher with the dev build on PATH: pipe an `initialize` JSON-RPC line into `cmd /c plugins\emeditor-mcp\scripts\launch.cmd`. A JSON-RPC reply means the launcher found and ran the shim; a `-32000` reply means EmEditor is not running.

PATH changes made while a Claude Code session is running do not reach it; restart the session.

## Conventions

- MIT license; see `LICENSE`.
- When information would otherwise appear in both a README and this file, keep it here and link to it from the README.
