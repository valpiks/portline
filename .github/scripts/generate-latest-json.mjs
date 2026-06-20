import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const args = new Map()
for (let index = 2; index < process.argv.length; index += 2) {
  args.set(process.argv[index], process.argv[index + 1])
}

const version = required('--version')
const repository = required('--repository')
const tag = required('--tag')
const distDir = required('--dist')
const outPath = required('--out')

const files = readdirSync(distDir).filter((file) => file !== 'latest.json' && file !== 'checksums.txt')
const assetByName = new Map(files.map((file) => [file, {
  url: `https://github.com/${repository}/releases/download/${tag}/${file}`,
  sha256: sha256(join(distDir, file)),
}]))

const darwinUniversal = assetByName.get('portline-darwin-universal.dmg')
const manifest = {
  version,
  notes: `Release ${tag}`,
  publishedAt: new Date().toISOString(),
  platforms: {
    'darwin-arm64': darwinUniversal,
    'darwin-amd64': darwinUniversal,
    'windows-amd64': assetByName.get('portline-windows-amd64.zip'),
    'windows-arm64': assetByName.get('portline-windows-arm64.zip'),
    'linux-amd64': assetByName.get('portline-linux-amd64.deb'),
    'linux-arm64': assetByName.get('portline-linux-arm64.deb'),
  },
}

for (const [platform, asset] of Object.entries(manifest.platforms)) {
  if (!asset) {
    throw new Error(`Missing release asset for ${platform}`)
  }
}

writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`)

function required(name) {
  const value = args.get(name)
  if (!value) {
    throw new Error(`Missing required argument ${name}`)
  }
  return value
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}
