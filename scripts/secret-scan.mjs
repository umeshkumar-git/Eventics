#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const RULES = [
  {
    name: 'JWT Token',
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  },
  {
    name: 'Supabase Secret/Service Key',
    regex: /\b(?:sb_secret_|sbp_)[A-Za-z0-9_-]{12,}\b/g,
  },
  {
    name: 'Database Connection URI with Credentials',
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s"'`<>]+:[^@\s"'`<>]+@[^\s"'`<>]+/gi,
  },
  {
    name: 'SendGrid API Key',
    regex: /\bSG\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\b/g,
  },
  {
    name: 'Resend API Key',
    regex: /\bre_[A-Za-z0-9_]{16,}\b/g,
  },
  {
    name: 'Private Key Block',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g,
  },
]

const PLACEHOLDER_HINTS = [
  'your_',
  'your-',
  'placeholder',
  'example',
  'redacted',
  'xxxxxx',
  'process.env',
]

const SKIP_DIRS = new Set(['.git', 'node_modules', '.next', 'out', 'build'])
const SKIP_FILES = new Set(['package-lock.json', 'scripts/secret-scan.mjs'])

function isPlaceholder(match) {
  const lower = match.toLowerCase()
  return PLACEHOLDER_HINTS.some((hint) => lower.includes(hint))
}

function scanText(filePath, content) {
  const hits = []
  const lines = content.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    for (const rule of RULES) {
      rule.regex.lastIndex = 0
      let match
      while ((match = rule.regex.exec(line)) !== null) {
        if (!isPlaceholder(match[0])) {
          hits.push({
            file: filePath,
            line: i + 1,
            rule: rule.name,
          })
        }
      }
    }
  }
  return hits
}

function collectWorkspaceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    const rel = path.relative(process.cwd(), full)
    if (entry.isDirectory()) {
      collectWorkspaceFiles(full, out)
    } else if (!SKIP_FILES.has(rel)) {
      out.push(rel)
    }
  }
  return out
}

function getStagedFiles() {
  const raw = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], {
    encoding: 'utf8',
  })
  return raw
    .split(/\r?\n/)
    .map((f) => f.trim())
    .filter((f) => f && !SKIP_FILES.has(f))
}

function readStagedContent(filePath) {
  return execFileSync('git', ['show', `:${filePath}`], { encoding: 'utf8' })
}

const stagedOnly = process.argv.includes('--staged')
const files = stagedOnly ? getStagedFiles() : collectWorkspaceFiles(process.cwd())
const allHits = []

for (const file of files) {
  try {
    const content = stagedOnly ? readStagedContent(file) : fs.readFileSync(file, 'utf8')
    allHits.push(...scanText(file, content))
  } catch {
    // Skip binary or unreadable entries
  }
}

if (allHits.length > 0) {
  console.error('Secret scan failed. Potential secrets detected (values redacted):')
  for (const hit of allHits) {
    console.error(`  - ${hit.file}:${hit.line} [${hit.rule}]`)
  }
  process.exit(1)
}

console.log(`Secret scan passed (${files.length} files checked, 0 secrets detected).`)
