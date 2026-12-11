@echo off
rem Starts EmEditor when it is closed, then runs the shim as the MCP server.
rem Claude Code runs this as a stdio server, so nothing but the shim's output
rem may reach stdout. The shim relays the client's JSON-RPC to EmEditor; the
rem start-emeditor call before it only brings the editor up, and its exit code
rem is a diagnostic rather than a failure.
setlocal

rem EMEDITOR_SHIM overrides the shim location. When it is set, it must name an
rem existing emeditor-mcp.exe: the override is authoritative, so a bad value is
rem an error rather than a reason to use a different binary.
set "SHIM=%EMEDITOR_SHIM%"
if not defined SHIM goto :find_shim

if not exist "%SHIM%" (
    >&2 echo EMEDITOR_SHIM is set to "%SHIM%", but that file does not exist.
    exit /b 1
)
if exist "%SHIM%\" (
    >&2 echo EMEDITOR_SHIM must point to emeditor-mcp.exe, not a directory: "%SHIM%"
    exit /b 1
)
goto :run_shim

:find_shim
rem Prefer the copy on PATH, then the one in an Emurasoft.EmEditor64* MSIX package.
if not defined SHIM (
    for %%I in (emeditor-mcp.exe) do set "SHIM=%%~$PATH:I"
)

rem Get-AppxPackage needs PowerShell, and -Command is not subject to
rem ExecutionPolicy, so no policy change is needed to run this.
if not defined SHIM (
    for /f "usebackq delims=" %%I in (`%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference = 'SilentlyContinue'; foreach ($package in Get-AppxPackage -Name 'Emurasoft.EmEditor64*') { $candidate = Join-Path $package.InstallLocation 'emeditor-mcp.exe'; if (Test-Path -LiteralPath $candidate) { $candidate; break } }"`) do set "SHIM=%%I"
)

if not defined SHIM (
    >&2 echo emeditor-mcp.exe was not found. Install EmEditor with MCP support, or add the folder containing emeditor-mcp.exe to PATH.
    exit /b 1
)

:run_shim
rem call keeps control here when the shim is a batch file: invoking one batch
rem file from another without call ends the caller, and the relay would never run.
rem
rem Waits up to 10 seconds for the editor's MCP pipe. When it does not appear,
rem the relay below still starts: the session keeps its cached tools and answers.
rem Its output goes to stderr so it cannot interrupt the JSON-RPC on stdout.
call "%SHIM%" start-emeditor >&2

call "%SHIM%"
exit /b %ERRORLEVEL%
