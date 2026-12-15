// Runs the plugin launcher the way Claude Code does on each OS, with a stub
// EmEditor standing in for the editor, and checks discovery, stdout, and exit
// codes. The runners have no EmEditor, so the editor connection cannot be
// tested here.
const { spawn, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const isWindows = process.platform === 'win32'
const repoRoot = path.resolve(__dirname, '..', '..')
const launcherDir = path.join(repoRoot, 'plugins', 'emeditor-mcp', 'bin')
const launcher = path.join(launcherDir, isWindows ? 'emeditor-mcp.cmd' : 'emeditor-mcp')
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'launcher-test-'))

const REQUEST = '{"jsonrpc":"2.0","id":1,"method":"initialize"}'
const SERVER_INFO = '{"jsonrpc":"2.0","id":1,"result":{"serverInfo":{"name":"launcher-test","version":"0.0.0"}}}'

// The stub fails the test if the launcher passes unexpected arguments, and
// answers one JSON-RPC request on stdout, like EmEditor in MCP mode without
// needing the editor.
const stubSource = `const args = process.argv.slice(2)
const expected = process.platform === 'win32' ? ['/mcp'] : []
if (args.join(' ') !== expected.join(' ')) {
  process.stderr.write('launcher-test: unexpected argument ' + args.join(' ') + '\\n')
  process.exit(1)
}
process.stdin.once('data', () => {
  process.stdout.write('${SERVER_INFO}\\n')
  process.exit(0)
})
`

// Windows looks for EmEditor.exe itself, so the stub there must be a real
// executable. Compile a small one rather than a batch file with another name.
function buildWindowsStub() {
  const csc = path.join(process.env.SystemRoot, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe')
  const source = path.join(work, 'stub.cs')
  const exe = path.join(work, 'EmEditor.exe')
  const code = `using System;
class Stub {
  static int Main(string[] args) {
    if (args.Length != 1 || args[0] != "/mcp") {
      Console.Error.WriteLine("launcher-test: unexpected argument " + string.Join(" ", args));
      return 1;
    }
    Console.In.ReadLine();
    Console.Out.WriteLine("${SERVER_INFO.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}");
    return 0;
  }
}
`
  fs.writeFileSync(source, code)
  const result = spawnSync(csc, ['/nologo', `/out:${exe}`, source], { encoding: 'utf8' })
  if (result.status !== 0) {
    throw new Error(`could not compile the Windows stub: ${result.error || result.stdout || result.stderr}`)
  }
  return exe
}

const stubJs = path.join(work, 'stub-mcp.js')
fs.writeFileSync(stubJs, stubSource)

let shim
if (isWindows) {
  shim = buildWindowsStub()
} else {
  shim = path.join(work, 'EmEditor')
  fs.writeFileSync(shim, `#!/bin/sh\nexec node "${stubJs}" "$@"\n`)
  fs.chmodSync(shim, 0o755)
}

// Windows cannot execute a .cmd directly, so go through the shell the way
// Claude Code does. The launcher runs the editor once, so the request can be
// written as soon as the process starts.
function runLauncher(env, request) {
  const command = isWindows ? process.env.ComSpec || 'cmd.exe' : launcher
  const args = isWindows ? ['/c', launcher] : []
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      env: { ...process.env, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    if (request) {
      child.stdin.write(`${request}\n`)
    }
    child.stdout.on('data', (chunk) => {
      stdout += chunk
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk
    })
    child.on('error', reject)
    child.on('close', (code) => {
      resolve({ code, stdout, stderr })
    })
  })
}

const failures = []

function check(condition, message) {
  if (!condition) {
    failures.push(message)
  }
}

function expectServes(result, label) {
  check(result.code === 0, `${label}: expected exit 0, got ${result.code}`)
  const lines = result.stdout.replace(/\r/g, '').split('\n').filter((line) => line !== '')
  check(lines.length === 1, `${label}: expected one stdout line, got ${lines.length}`)
  check(lines[0] === SERVER_INFO, `${label}: unexpected stdout: ${result.stdout}`)
  check(
    !result.stderr.includes('unexpected argument'),
    `${label}: launcher passed an unexpected argument: ${result.stderr}`,
  )
}

function expectLauncherError(result, label, message) {
  check(result.code === 1, `${label}: expected exit 1, got ${result.code}`)
  check(result.stdout === '', `${label}: a failing launcher wrote to stdout`)
  check(result.stderr.includes(message), `${label}: stderr is missing "${message}"`)
}

function copyWindowsStub(destination) {
  fs.mkdirSync(path.dirname(destination), { recursive: true })
  fs.copyFileSync(shim, destination)
}

async function main() {
  if (isWindows) {
    expectServes(await runLauncher({ EMEDITOR_PATH: shim }, REQUEST), 'override')
    expectLauncherError(
      await runLauncher({ EMEDITOR_PATH: path.join(work, 'missing') }, null),
      'missing override',
      'that file does not exist',
    )
    expectLauncherError(
      await runLauncher({ EMEDITOR_PATH: work }, null),
      'directory override',
      'must point to EmEditor.exe, not a directory',
    )

    // Packaged install: the per-family execution alias under WindowsApps.
    const localAppData = path.join(work, 'localappdata')
    const alias = path.join(
      localAppData,
      'Microsoft',
      'WindowsApps',
      'Emurasoft.EmEditor64MSIX_test',
      'EmEditor.exe',
    )
    copyWindowsStub(alias)
    expectServes(
      await runLauncher({ EMEDITOR_PATH: '', LOCALAPPDATA: localAppData }, REQUEST),
      'packaged alias discovery',
    )

    // Installer or portable install: EmEditor.exe on PATH.
    const pathDir = path.join(work, 'path')
    copyWindowsStub(path.join(pathDir, 'EmEditor.exe'))
    expectServes(
      await runLauncher(
        { EMEDITOR_PATH: '', LOCALAPPDATA: path.join(work, 'no-packages'), PATH: `${pathDir};${process.env.PATH}` },
        REQUEST,
      ),
      'PATH discovery',
    )
  } else {
    expectServes(await runLauncher({ EMEDITOR_SHIM: shim }, REQUEST), 'override')

    // Discovery: helper inside EmEditor.app under ~/Applications.
    const helperDir = path.join(os.homedir(), 'Applications', 'EmEditor.app', 'Contents', 'Helpers')
    fs.mkdirSync(helperDir, { recursive: true })
    const helper = path.join(helperDir, 'emeditor-mcp')
    fs.writeFileSync(helper, `#!/bin/sh\nexec node "${stubJs}" "$@"\n`)
    fs.chmodSync(helper, 0o755)
    expectServes(await runLauncher({ EMEDITOR_SHIM: '' }, REQUEST), 'discovery')

    expectLauncherError(
      await runLauncher({ EMEDITOR_SHIM: path.join(work, 'missing') }, null),
      'missing override',
      'that file does not exist',
    )
    expectLauncherError(
      await runLauncher({ EMEDITOR_SHIM: work }, null),
      'directory override',
      'not a directory',
    )
  }

  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`FAIL: ${failure}`)
    }
    process.exit(1)
  }
  console.log('launcher smoke test passed')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
