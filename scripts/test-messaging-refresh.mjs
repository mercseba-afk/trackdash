// Exercise the actual component effects with controlled transports. Database
// permissions and deal transitions are checked by audit-user-flows.sql.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function load(file, mocks, globals = {}) {
  const exports = {}
  const source = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  vm.runInNewContext(source, { exports, console, ...globals, require(name) {
    if (name in mocks) return mocks[name]
    if (name === '@/lib/messaging-inbox') return load('lib/messaging-inbox.ts', {})
    if (name === '@/lib/collection-limit') return load('lib/collection-limit.ts', {})
    if (name === 'react/jsx-runtime') return { jsx: (type, props, key) => ({ type, props, key }), jsxs: (type, props, key) => ({ type, props, key }) }
    if (name === 'lucide-react' || name.startsWith('@/components/') || name === 'next/link') return new Proxy({}, { get: (_, key) => String(key) })
    throw Error('Unexpected import ' + name)
  } })
  return exports
}

function fixture() {
  const effects = [], channels = [], removed = [], events = new Map()
  const window = { addEventListener: (name, cb) => events.set('window:' + name, cb), removeEventListener: name => events.delete('window:' + name) }
  const document = { visibilityState: 'visible', addEventListener: (name, cb) => events.set('document:' + name, cb), removeEventListener: name => events.delete('document:' + name) }
  const react = { useState: value => [typeof value === 'function' ? value() : value, () => {}], useRef: value => ({ current: value }), useMemo: fn => fn(), useCallback: fn => fn, useEffect: fn => effects.push(fn) }
  const client = { channel(name) {
    const channel = { name, handlers: [], on(_kind, filter, cb) { this.handlers.push({ filter, cb }); return this }, subscribe(cb) { this.subscribed = cb; return this } }
    channels.push(channel)
    return channel
  }, removeChannel: async channel => removed.push(channel) }
  return { effects, channels, removed, events, window, document, react, client }
}

test('an incoming request and acceptance refresh the conversation list without reopening Messages', async () => {
  const f = fixture()
  let reads = 0
  const user = { id: 'buyer' }
  const { MessagesScreenV2 } = load('components/screens/messages-screen-v2.tsx', {
    react: f.react,
    'next/navigation': { useRouter: () => ({}), useSearchParams: () => ({ get: () => null }) },
    '@/lib/actions/messaging': { getMyConversationsAction: async () => { reads++; return [] } },
    '@/lib/supabase/client': { createClient: () => f.client },
    '@/lib/store': { useStore: () => ({ user }) },
    '@/lib/i18n': { useI18n: () => ({ locale: 'it', t: value => value }) },
    sonner: { toast: {} },
  }, { window: f.window, document: f.document })
  MessagesScreenV2()
  const cleanups = f.effects.map(fn => fn())
  const channel = f.channels.find(c => c.name === 'conversation-list:buyer')
  assert.ok(channel)
  const handler = channel.handlers.find(h => h.filter.table === 'conversations')
  const before = reads
  if (['*', 'INSERT'].includes(handler.filter.event)) handler.cb({ eventType: 'INSERT' })
  assert.equal(reads, before + 1)
  if (['*', 'UPDATE'].includes(handler.filter.event)) handler.cb({ eventType: 'UPDATE' })
  assert.equal(reads, before + 2, 'acceptance must refresh the waiting requester too')
  channel.subscribed('SUBSCRIBED')
  assert.equal(reads, before + 3, 'reconnect retrieves changes missed offline')
  cleanups.forEach(fn => fn?.())
  assert.ok(f.removed.includes(channel))
})

test('returning to a deal or reconnecting retrieves the latest offer, with no background polling', async () => {
  const f = fixture()
  let reads = 0
  const { DealPanel } = load('components/messaging/deal-panel.tsx', {
    react: f.react,
    '@/lib/actions/messaging': { getConversationDealAction: async () => { reads++; return { offers: [], sale: null } } },
    '@/lib/supabase/client': { createClient: () => f.client },
    '@/lib/store': { useStore: () => ({ user: { id: 'buyer' } }) },
    sonner: { toast: {} },
  }, { window: f.window, document: f.document })
  DealPanel({ conversation: { id: 'deal', askingCurrency: 'EUR' }, locale: 'it' })
  const cleanups = f.effects.map(fn => fn())
  const channel = f.channels.find(c => c.name === 'deal:deal')
  const before = reads
  channel.subscribed('SUBSCRIBED')
  assert.equal(reads, before + 1)
  f.document.visibilityState = 'hidden'
  channel.handlers[0].cb()
  assert.equal(reads, before + 1)
  f.document.visibilityState = 'visible'
  f.events.get('document:visibilitychange')()
  assert.equal(reads, before + 2)
  f.events.get('window:focus')()
  assert.equal(reads, before + 3)
  assert.equal(channel.handlers.every(h => h.filter.filter === 'conversation_id=eq.deal'), true)
  cleanups.forEach(fn => fn?.())
  assert.equal(f.events.size, 0)
  assert.ok(f.removed.includes(channel))
})

test('legacy notification links keep the exact conversation through login and universe routing', async () => {
  const id = '129fcf3e-25a2-4bcd-8ff9-5ceebbcc3822'
  let user = null
  let row
  const tx = {
    select: () => tx,
    from: () => tx,
    innerJoin: () => tx,
    where: async () => row ? [row] : [],
  }
  const { default: Page } = load('app/messages/page.tsx', {
    'next/navigation': { redirect: (href) => { throw new Error(href) } },
    '@/lib/auth/current-user': { getCurrentUser: async () => user },
    '@/lib/db/rls': { withUserContext: async (_, run) => run(tx) },
    '@/lib/db/schema': { categories: {}, conversations: {}, products: {} },
    'drizzle-orm': { and: () => {}, eq: () => {}, or: () => {} },
  })
  const open = () => Page({ searchParams: Promise.resolve({ conversation: id }) })
  await assert.rejects(open, { message: '/login?next=' + encodeURIComponent('/messages?conversation=' + id) })
  user = { id: 'participant' }
  await assert.rejects(open, { message: '/messages' })
  row = { slug: 'speed-champions' }
  await assert.rejects(open, { message: '/speed-champions/messages?conversation=' + id })
  row = { slug: 'hotwheels' }
  await assert.rejects(open, { message: '/hotwheels/messages?conversation=' + id })
  row = { slug: 'mini4wd' }
  assert.ok(await open())
})

test('the inbox highlights only the conversation that has a sale reminder or unread messages', () => {
  const f = fixture()
  const noActivity = { messageCount: 0, requestCount: 0, offerCount: 0, followupCount: 0, confirmationCount: 0 }
  const shared = {
    status: 'accepted',
    vertical: 'speedchampions',
    otherUsername: 'collector',
    release: { editionName: 'Ferrari F40 Competizione', itemNumber: '75890' },
    requestMessage: 'Ciao',
  }
  const rows = [
    { ...shared, id: 'quiet', inboxActivity: noActivity },
    { ...shared, id: 'reminder', inboxActivity: { ...noActivity, followupCount: 1 } },
    { ...shared, id: 'unread', inboxActivity: { ...noActivity, messageCount: 2 } },
  ]
  f.react.useState = value => [Array.isArray(value) ? rows : value === true ? false : value, () => {}]
  const { MessagesScreenV2 } = load('components/screens/messages-screen-v2.tsx', {
    react: f.react,
    'next/navigation': { useSearchParams: () => ({ get: () => null }) },
    '@/lib/actions/messaging': {},
    '@/lib/supabase/client': {},
    '@/lib/store': { useStore: () => ({ user: { id: 'collector' } }) },
    '@/lib/i18n': { useI18n: () => ({ locale: 'it', t: value => value }) },
    sonner: { toast: {} },
  })

  const view = MessagesScreenV2({ universe: 'speedchampions' })
  const listCard = view.props.children[1]
  const [quiet, reminder, unread] = listCard.props.children[1].props.children
  assert.doesNotMatch(quiet.props.className, /bg-(amber|brand)/)
  assert.match(reminder.props.className, /bg-amber/)
  assert.match(unread.props.className, /bg-brand/)
  assert.match(JSON.stringify(reminder), /Promemoria vendita/)
  assert.match(JSON.stringify(unread), /2 messaggi non letti/)
  assert.doesNotMatch(JSON.stringify(quiet), /Promemoria vendita|messaggi non letti/)
})
