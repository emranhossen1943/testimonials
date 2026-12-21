// PostToolUse hook: builds after C# edits and lints after client edits.
// Exit code 2 sends stderr back to Claude, so errors surface right after the edit that caused them.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const input = JSON.parse(readFileSync(0, 'utf8'))
const editedPath = input.tool_input?.file_path
if (!editedPath) process.exit(0)

const file = path.resolve(root, editedPath)
const relative = path.relative(root, file).split(path.sep).join('/')
if (relative.startsWith('..') || path.isAbsolute(relative) || !existsSync(file)) process.exit(0)

if (/\.(cs|csproj)$/.test(relative)) {
  // A separate output folder, because a running API locks the DLLs in bin/.
  const result = run('dotnet', [
    'build', 'Testimonials.slnx', '--artifacts-path', 'artifacts/hook', '--nologo', '-v', 'q', '-clp:NoSummary',
  ], root)
  const errors = [...new Set(result.output.split(/\r?\n/).filter((line) => /\berror\b/i.test(line)))]
  report(result, 'dotnet build', errors.join('\n') || result.output)
} else if (/^client\/.*\.tsx?$/.test(relative)) {
  const client = path.join(root, 'client')
  const oxlint = path.join(client, 'node_modules', 'oxlint', 'bin', 'oxlint')
  if (!existsSync(oxlint)) process.exit(0) // npm install hasn't run yet
  const result = run(process.execPath, [oxlint, '--deny-warnings', file], client)
  report(result, 'oxlint', result.output)
}

function run(command, args, cwd) {
  const { status, stdout, stderr, error } = spawnSync(command, args, { cwd, encoding: 'utf8' })
  return { status, output: error ? String(error) : `${stdout}${stderr}`.trim() }
}

function report(result, name, details) {
  if (result.status === 0) return
  console.error(`${name} failed after editing ${relative}:\n${details.slice(0, 6000)}`)
  process.exit(2)
}
