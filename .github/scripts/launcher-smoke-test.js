// Runs the plugin launcher the way Claude Code does on each OS, with a stub
// shim standing in for EmEditor, and checks discovery, stdout, and exit codes.
// The runners have no EmEditor, so the editor connection cannot be tested here.
const { spawn } = require('node:child_process')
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

// The stub answers the start-emeditor call on stderr and one JSON-RPC request
// on stdout, like the real shim, without needing an editor.
const stubSource = `const args = process.argv.slice(2)
if (args[0] === 'start-emeditor') {
  process.stderr.write('launcher-test: start-emeditor\\n')
  process.exit(0)
}
process.stdin.once('data', () => {
  process.stdout.write('{"jsonrpc":"2.0","id":1,"result":{"serverInfo":{"name":"launcher-test","version":"0.0.0"}}}\\n')
  process.exit(0)
})
`

const stubJs = path.join(work, 'stub-mcp.js')
fs.writeFileSync(stubJs, stubSource)

const shim = path.join(work, isWindows ? 'stub.cmd' : 'stub.sh')
if (isWindows) {
  fs.writeFileSync(shim, '@echo off\r\nnode "%~dp0stub-mcp.js" %*\r\n')
} else {
  fs.writeFileSync(shim, '#!/bin/sh\nexec node "$(dirname "$0")/stub-mcp.js" "$@"\n')
  fs.chmodSync(shim, 0o755)
}

// Windows cannot execute a .cmd directly, so go through the shell the way
// Claude Code does. The request is written only after start-emeditor has
// answered, because the launcher runs the shim twice and a request queued
// before the first run can be lost.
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
    let sent = false
    const sendRequest = () => {
      if (sent || !request) {
        return
      }
      sent = true
      child.stdin.write(`${request}\n`)
    }
    const timer = setTimeout(sendRequest, 3000)
    child.stdout.on('data', (chunk) => {
      stdout += chunk
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk
      sendRequest()
    })
    child.on('error', reject)
    child.on('close', (code) => {
      clearTimeout(timer)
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
  const lines = result.stdout.split('\n').filter((line) => line !== '')
  check(lines.length === 1, `${label}: expected one stdout line, got ${lines.length}`)
  check(lines[0] === SERVER_INFO, `${label}: unexpected stdout: ${result.stdout}`)
  check(result.stderr.includes('start-emeditor'), `${label}: stderr is missing start-emeditor`)
}

function expectLauncherError(result, label, message) {
  check(result.code === 1, `${label}: expected exit 1, got ${result.code}`)
  check(result.stdout === '', `${label}: a failing launcher wrote to stdout`)
  check(result.stderr.includes(message), `${label}: stderr is missing "${message}"`)
}

async function main() {
  expectServes(await runLauncher({ EMEDITOR_SHIM: shim }, REQUEST), 'override')

  if (!isWindows) {
    // Discovery: no override, helper inside EmEditor.app under ~/Applications.
    const helperDir = path.join(os.homedir(), 'Applications', 'EmEditor.app', 'Contents', 'Helpers')
    fs.mkdirSync(helperDir, { recursive: true })
    const helper = path.join(helperDir, 'emeditor-mcp')
    fs.writeFileSync(helper, `#!/bin/sh\nexec node "${stubJs}" "$@"\n`)
    fs.chmodSync(helper, 0o755)
    expectServes(await runLauncher({ EMEDITOR_SHIM: '' }, REQUEST), 'discovery')
  }

  // Windows checks PATH and the Appx packages instead, which cannot be faked.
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
