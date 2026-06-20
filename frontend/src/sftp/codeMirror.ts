import { cpp } from '@codemirror/lang-cpp'
import { css } from '@codemirror/lang-css'
import { go } from '@codemirror/lang-go'
import { html } from '@codemirror/lang-html'
import { java } from '@codemirror/lang-java'
import { javascript } from '@codemirror/lang-javascript'
import { json } from '@codemirror/lang-json'
import { markdown } from '@codemirror/lang-markdown'
import { php } from '@codemirror/lang-php'
import { python } from '@codemirror/lang-python'
import { rust } from '@codemirror/lang-rust'
import { sass } from '@codemirror/lang-sass'
import { sql } from '@codemirror/lang-sql'
import { vue } from '@codemirror/lang-vue'
import { xml } from '@codemirror/lang-xml'
import { yaml } from '@codemirror/lang-yaml'
import { StreamLanguage } from '@codemirror/language'
import { Extension } from '@codemirror/state'
import { cmake } from '@codemirror/legacy-modes/mode/cmake'
import { diff } from '@codemirror/legacy-modes/mode/diff'
import { dockerFile } from '@codemirror/legacy-modes/mode/dockerfile'
import { groovy } from '@codemirror/legacy-modes/mode/groovy'
import { lua } from '@codemirror/legacy-modes/mode/lua'
import { nginx } from '@codemirror/legacy-modes/mode/nginx'
import { perl } from '@codemirror/legacy-modes/mode/perl'
import { powerShell } from '@codemirror/legacy-modes/mode/powershell'
import { properties } from '@codemirror/legacy-modes/mode/properties'
import { ruby } from '@codemirror/legacy-modes/mode/ruby'
import { shell } from '@codemirror/legacy-modes/mode/shell'
import { toml } from '@codemirror/legacy-modes/mode/toml'

type LanguageDefinition = {
  name: string
  extensions?: string[]
  filenames?: string[]
  filenamePatterns?: RegExp[]
  loader: () => Extension
}

const stream = (parser: Parameters<typeof StreamLanguage.define>[0]) => StreamLanguage.define(parser)

const languageRegistry: LanguageDefinition[] = [
  {
    name: 'dockerfile',
    filenames: ['dockerfile', 'containerfile'],
    filenamePatterns: [/^dockerfile[\w.-]*$/, /^containerfile[\w.-]*$/],
    loader: () => stream(dockerFile),
  },
  {
    name: 'env',
    filenames: ['.env'],
    filenamePatterns: [/^\.env(\..+)?$/],
    loader: () => stream(properties),
  },
  {
    name: 'shell',
    extensions: ['sh', 'bash', 'zsh', 'fish', 'ksh', 'command', 'tool'],
    filenames: ['.bashrc', '.bash_profile', '.zshrc', '.zprofile', '.profile', '.kshrc'],
    loader: () => stream(shell),
  },
  {
    name: 'powershell',
    extensions: ['ps1', 'psm1', 'psd1'],
    loader: () => stream(powerShell),
  },
  {
    name: 'nginx',
    extensions: ['nginxconf'],
    filenames: ['nginx.conf'],
    filenamePatterns: [/^nginx\..*\.conf$/, /nginx.*\.conf$/],
    loader: () => stream(nginx),
  },
  {
    name: 'yaml',
    extensions: ['yaml', 'yml'],
    filenames: ['docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml'],
    loader: () => yaml(),
  },
  {
    name: 'json',
    extensions: ['json', 'jsonc', 'json5', 'map', 'webmanifest', 'lock'],
    filenames: ['package-lock.json', 'composer.lock'],
    loader: () => json(),
  },
  {
    name: 'javascript',
    extensions: ['js', 'jsx', 'mjs', 'cjs'],
    loader: () => javascript({ jsx: true }),
  },
  {
    name: 'typescript',
    extensions: ['ts', 'tsx', 'mts', 'cts'],
    loader: () => javascript({ jsx: true, typescript: true }),
  },
  {
    name: 'vue',
    extensions: ['vue'],
    loader: () => vue(),
  },
  {
    name: 'html',
    extensions: ['html', 'htm', 'xhtml', 'shtml'],
    loader: () => html(),
  },
  {
    name: 'xml',
    extensions: ['xml', 'svg', 'xsd', 'xsl', 'xslt', 'plist', 'rss', 'atom'],
    loader: () => xml(),
  },
  {
    name: 'css',
    extensions: ['css'],
    loader: () => css(),
  },
  {
    name: 'scss',
    extensions: ['scss', 'sass'],
    loader: () => sass(),
  },
  {
    name: 'markdown',
    extensions: ['md', 'markdown', 'mdown', 'mkd', 'mdx'],
    loader: () => markdown(),
  },
  {
    name: 'sql',
    extensions: ['sql', 'psql', 'pgsql', 'mysql'],
    loader: () => sql(),
  },
  {
    name: 'python',
    extensions: ['py', 'pyw', 'pyi', 'rpy'],
    filenames: ['requirements.txt', 'pipfile'],
    loader: () => python(),
  },
  {
    name: 'php',
    extensions: ['php', 'phtml', 'php3', 'php4', 'php5', 'php7', 'phps'],
    loader: () => php(),
  },
  {
    name: 'go',
    extensions: ['go', 'mod', 'sum'],
    filenames: ['go.mod', 'go.sum'],
    loader: () => go(),
  },
  {
    name: 'rust',
    extensions: ['rs'],
    loader: () => rust(),
  },
  {
    name: 'java',
    extensions: ['java', 'kt', 'kts', 'scala'],
    loader: () => java(),
  },
  {
    name: 'cpp',
    extensions: ['c', 'h', 'cc', 'cpp', 'cxx', 'hpp', 'hh', 'hxx', 'm', 'mm'],
    loader: () => cpp(),
  },
  {
    name: 'ruby',
    extensions: ['rb', 'gemspec', 'rake'],
    filenames: ['gemfile', 'rakefile', 'guardfile'],
    loader: () => stream(ruby),
  },
  {
    name: 'lua',
    extensions: ['lua'],
    loader: () => stream(lua),
  },
  {
    name: 'perl',
    extensions: ['pl', 'pm', 't'],
    loader: () => stream(perl),
  },
  {
    name: 'groovy',
    extensions: ['groovy', 'gradle'],
    filenames: ['jenkinsfile'],
    loader: () => stream(groovy),
  },
  {
    name: 'toml',
    extensions: ['toml'],
    filenames: ['cargo.toml', 'pyproject.toml'],
    loader: () => stream(toml),
  },
  {
    name: 'properties',
    extensions: ['properties', 'ini', 'cfg', 'conf', 'service', 'timer', 'socket'],
    filenames: ['.editorconfig'],
    loader: () => stream(properties),
  },
  {
    name: 'cmake',
    extensions: ['cmake'],
    filenames: ['cmakelists.txt'],
    loader: () => stream(cmake),
  },
  {
    name: 'diff',
    extensions: ['diff', 'patch'],
    loader: () => stream(diff),
  },
]

const splitFileName = (filePath: string) => {
  const fileName = filePath.split('/').filter(Boolean).pop()?.toLowerCase() ?? filePath.toLowerCase()
  const extension = fileName.includes('.') ? fileName.split('.').pop() ?? '' : ''

  return { fileName, extension }
}

const matchesLanguage = (definition: LanguageDefinition, fileName: string, extension: string) => {
  return (
    definition.extensions?.includes(extension) ||
    definition.filenames?.includes(fileName) ||
    definition.filenamePatterns?.some((pattern) => pattern.test(fileName))
  )
}

export const getCodeMirrorExtensions = (filePath: string): Extension[] => {
  const { fileName, extension } = splitFileName(filePath)
  const match = languageRegistry.find((definition) => matchesLanguage(definition, fileName, extension))

  return match ? [match.loader()] : []
}
