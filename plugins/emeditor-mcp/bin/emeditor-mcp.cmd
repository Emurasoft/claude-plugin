@echo off
rem Finds the shim and runs it as the MCP server relay.
rem Claude Code runs this as a stdio server, so nothing but the shim's output
rem may reach stdout. The shim relays the client's JSON-RPC to EmEditor; while
rem EmEditor is closed it answers the session itself, serving its cached tool
rem list plus StartEmEditor, which opens the editor when the model calls it.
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
rem Find emeditor-mcp.exe on PATH. The MSIX package exposes the shim through a
rem Windows app execution alias in %LOCALAPPDATA%\Microsoft\WindowsApps, which
rem is on PATH and launches the packaged shim with package identity.
for %%I in (emeditor-mcp.exe) do set "SHIM=%%~$PATH:I"

if not defined SHIM (
    >&2 echo emeditor-mcp.exe was not found on PATH. Install EmEditor with MCP support, or add the folder containing emeditor-mcp.exe to PATH.
    exit /b 1
)

:run_shim
rem call keeps control here when the shim is a batch file: invoking one batch
rem file from another without call ends the caller, and the relay would never run.
call "%SHIM%"
exit /b %ERRORLEVEL%
