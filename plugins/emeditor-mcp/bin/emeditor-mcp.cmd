@echo off
rem Runs EmEditor in its MCP mode, which relays the session to the MCP shim.
rem Claude Code runs this as a stdio server, so nothing but the relay's output
rem may reach stdout. EmEditor forwards the client's JSON-RPC to the editor;
rem while EmEditor is closed it answers the session itself, serving its cached
rem tool list plus StartEmEditor, which opens the editor when the model calls it.
setlocal

rem EMEDITOR_PATH overrides the EmEditor location. When it is set, it must name
rem an existing EmEditor.exe: the override is authoritative, so a bad value is
rem an error rather than a reason to look elsewhere.
if not defined EMEDITOR_PATH goto :find_packaged

set "EDITOR=%EMEDITOR_PATH%"
if not exist "%EDITOR%" (
    >&2 echo EMEDITOR_PATH is set to "%EDITOR%", but that file does not exist.
    exit /b 1
)
if exist "%EDITOR%\" (
    >&2 echo EMEDITOR_PATH must point to EmEditor.exe, not a directory: "%EDITOR%"
    exit /b 1
)
goto :run_editor

:find_packaged
rem The MSIX package exposes EmEditor.exe through a Windows app execution alias.
rem The per-family folder under WindowsApps launches the packaged editor with
rem package identity.
for /d %%D in ("%LOCALAPPDATA%\Microsoft\WindowsApps\Emurasoft.EmEditor*") do (
    if not defined EDITOR if exist "%%~D\EmEditor.exe" set "EDITOR=%%~D\EmEditor.exe"
)
if defined EDITOR goto :run_editor

rem Normal installer and portable installs put EmEditor.exe on PATH.
for %%I in (EmEditor.exe) do set "EDITOR=%%~$PATH:I"
if not defined EDITOR (
    >&2 echo EmEditor.exe was not found. Install EmEditor with MCP support.
    exit /b 1
)

:run_editor
"%EDITOR%" /mcp
exit /b %ERRORLEVEL%
