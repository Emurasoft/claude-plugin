@echo off
rem Starts EmEditor when it is closed, then runs the shim as the MCP server.
rem Claude Code runs this as a stdio server, so nothing but the shim's output
rem may reach stdout. The shim relays the client's JSON-RPC to EmEditor; the
rem start-emeditor call before it only brings the editor up, and its exit code
rem is a diagnostic rather than a failure.
setlocal

rem Prefer the copy on PATH, then the one in an Emurasoft.EmEditor64* MSIX package.
set "SHIM="
for %%I in (emeditor-mcp.exe) do set "SHIM=%%~$PATH:I"

rem Get-AppxPackage needs PowerShell, and -Command is not subject to
rem ExecutionPolicy, so no policy change is needed to run this.
if not defined SHIM (
    for /f "usebackq delims=" %%I in (`%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference = 'SilentlyContinue'; foreach ($package in Get-AppxPackage -Name 'Emurasoft.EmEditor64*') { $candidate = Join-Path $package.InstallLocation 'emeditor-mcp.exe'; if (Test-Path -LiteralPath $candidate) { $candidate; break } }"`) do set "SHIM=%%I"
)

if not defined SHIM (
    >&2 echo emeditor-mcp.exe was not found. Install EmEditor with MCP support, or add the folder containing emeditor-mcp.exe to PATH.
    exit /b 1
)

rem Waits up to 10 seconds for the editor's MCP pipe. When it does not appear,
rem the relay below still starts: the session keeps its cached tools and answers.
rem Its output goes to stderr so it cannot interrupt the JSON-RPC on stdout.
"%SHIM%" start-emeditor >&2

"%SHIM%"
exit /b %ERRORLEVEL%
