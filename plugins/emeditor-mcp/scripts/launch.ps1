# Starts EmEditor when it is closed, then runs the shim as the MCP server.
#
# Claude Code runs this through launch.cmd. The shim relays the client's
# JSON-RPC to EmEditor; the start-emeditor call before it only brings the
# editor up, and its exit code is a diagnostic rather than a failure.

$ErrorActionPreference = 'SilentlyContinue'

$shim = where.exe emeditor-mcp.exe 2>$null | Select-Object -First 1
if (-not $shim) {
    try {
        $shim = Get-AppxPackage -Name 'Emurasoft.EmEditor64*' |
            ForEach-Object { Join-Path $_.InstallLocation 'emeditor-mcp.exe' } |
            Where-Object { Test-Path -LiteralPath $_ } |
            Select-Object -First 1
    } catch {
    }
}
if (-not $shim) {
    [Console]::Error.WriteLine('emeditor-mcp.exe was not found. Install EmEditor with MCP support, or add the folder containing emeditor-mcp.exe to PATH.')
    exit 1
}

# Waits up to 10 seconds for the editor's MCP pipe. When it does not appear,
# the relay below still starts: the session keeps its cached tools and answers.
& $shim start-emeditor

& $shim
exit $LASTEXITCODE
