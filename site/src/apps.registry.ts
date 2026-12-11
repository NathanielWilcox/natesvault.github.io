export type AppStatus = 'planned' | 'in-progress' | 'live'

export interface VaultApp {
  id: string
  name: string
  description: string
  icon: string
  status: AppStatus
  tags: string[]
  repoPath: string
  docsPath: string
  techStack: string[]
  localRun: string[]
  liveUrl?: string
  exampleNotice?: string
}

export const apps: VaultApp[] = [
  {
    id: 'starboard',
    name: 'Starboard',
    description: 'A small interactive counter demo for testing The Vault launch flow.',
    icon: '🚀',
    status: 'live',
    tags: ['productivity', 'dashboard', 'sample'],
    repoPath: 'apps/starboard',
    docsPath: 'apps/starboard/README.md',
    techStack: ['HTML', 'CSS', 'JavaScript'],
    localRun: [
      'npm ci --prefix site',
      'node site/node_modules/vite/bin/vite.js apps/starboard --base=/ --host=127.0.0.1',
    ],
    liveUrl: 'https://nathanielwilcox.github.io/natesvault.github.io/starboard/',
    exampleNotice: 'Template/example only — Starboard is not a real product.',
  },
  {
    id: 'field-notes',
    name: 'Field Notes',
    description: 'An in-progress home for collecting notes, references, and small discoveries.',
    icon: '🗒️',
    status: 'in-progress',
    tags: ['notes', 'research', 'sample'],
    repoPath: 'apps/field-notes',
    docsPath: 'apps/field-notes/README.md',
    techStack: ['TypeScript', 'Vite'],
    localRun: [],
  },
  {
    id: 'gear-inventory',
    name: 'Field Kit',
    description: 'A local-first packing list for camping gear and Ren Faire essentials.',
    icon: '🎒',
    status: 'in-progress',
    tags: ['frontend', 'crud', 'inventory', 'local-first'],
    repoPath: 'apps/gear-inventory',
    docsPath: 'apps/gear-inventory/README.md',
    techStack: ['React', 'TypeScript', 'Vite', 'Local Storage'],
    localRun: [
      'npm ci --prefix site',
      'node site/node_modules/vite/bin/vite.js apps/gear-inventory --config site/vite.config.ts --host 127.0.0.1',
    ],
  },
  {
    id: 'subscription-comparison',
    name: 'Subscription Scout',
    description: 'Compare subscription pricing across AI, photo, music, streaming, and gaming tools.',
    icon: '🔎',
    status: 'in-progress',
    tags: ['subscriptions', 'pricing', 'AI', 'photo', 'music', 'streaming', 'gaming'],
    repoPath: 'apps/subscription-comparison',
    docsPath: 'apps/subscription-comparison/README.md',
    techStack: ['React', 'TypeScript', 'Vite', 'Static pricing snapshots'],
    localRun: [
      'npm ci --prefix site',
      'node site/node_modules/vite/bin/vite.js apps/subscription-comparison --config site/vite.config.ts --host 127.0.0.1',
    ],
  },
]
