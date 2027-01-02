// The built files name no address the app could load from. No browser needed.
import { expect, test } from '@playwright/test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CONTENT_SECURITY_POLICY } from '../../build/csp'

const citations = JSON.parse(
  readFileSync('src/rules/config/default-citations.json', 'utf8'),
) as unknown

// Text only: XML namespaces, and links inside library error messages.
const NOT_LOADED = [
  'http://www.w3.org/1998/Math/MathML',
  'http://www.w3.org/1999/xlink',
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/XML/1998/namespace',
  'https://react.dev/errors/',
  'https://bit.ly/wb-precache',
]

const ADDRESS = /\b(?:https?|wss?):\/\/[^"'`\s)<>\\]+/g

function builtFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? builtFiles(path) : [path]
  })
}

// Playwright requires the first argument to be a pattern.
// eslint-disable-next-line no-empty-pattern
test('the built files hold no external address the app loads', ({}, info) => {
  const directory = `node_modules/.tmp/production/${info.project.name}`
  const files = builtFiles(directory).filter((file) =>
    /\.(css|html|js|json|svg|webmanifest)$/.test(file),
  )
  // Citation addresses are written into exports as text.
  const cited = JSON.stringify(citations).match(ADDRESS) ?? []
  const unexpected = files.flatMap((file) =>
    (readFileSync(file, 'utf8').match(ADDRESS) ?? [])
      .filter((address) => ![...NOT_LOADED, ...cited].includes(address))
      .map((address) => `${file}: ${address}`),
  )

  expect(files.length).toBeGreaterThan(5)
  expect(unexpected).toEqual([])

  // Nothing the page or the manifest links to starts with a scheme or "//".
  const page = readFileSync(join(directory, 'index.html'), 'utf8')
  const manifest = JSON.parse(
    readFileSync(join(directory, 'manifest.webmanifest'), 'utf8'),
  ) as { start_url: string; scope: string; icons: { src: string }[] }
  const links = [
    ...[...page.matchAll(/\b(?:src|href)="([^"]*)"/g)].map((match) => match[1]),
    ...files
      .filter((file) => file.endsWith('.css'))
      .flatMap((file) => [
        ...readFileSync(file, 'utf8').matchAll(/url\(\s*["']?([^"')]+)/g),
      ])
      .map((match) => match[1]),
    manifest.start_url,
    manifest.scope,
    ...manifest.icons.map(({ src }) => src),
  ]

  expect(links.length).toBeGreaterThan(5)
  expect(
    links.filter((link) => /^(?:[a-z][a-z+.-]*:|\/\/)/i.test(link)),
  ).toEqual([])
  expect(page.replaceAll('&#39;', "'")).toContain(
    `http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}"`,
  )
})
