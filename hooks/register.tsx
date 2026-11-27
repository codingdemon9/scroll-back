import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { anchorFrom, snippet } from './lib'
import type { OnScreen, Seen } from './lib'

const PANE = 'scroll-back'
const TITLE = 'Where I was reading'

// The tag declines what the earlier version stored (it had no `text`).
const anchor = atom({ plugin: 'scroll-back', key: 'anchor' } as const, null, { shape: 'anchor-2' })

export const register: Register = on => {
  // Every transcript message drawn so far, by render id, in order.
  const seen = new Map<string, Seen>()
  let nextSeq = 0
  // A spot you marked yourself with right-click → "Remember this spot".
  let pinned: string | null = null

  const track = (requestId: string, kind: Seen['kind'], text: string, onScreen: OnScreen | null | undefined) => {
    const prev = seen.get(requestId)
    seen.set(requestId, {
      seq: prev?.seq ?? nextSeq++,
      kind,
      text,
      onScreen: onScreen === undefined ? prev?.onScreen : (onScreen ?? undefined),
    })
  }

  const ordered = () => [...seen.entries()].sort((a, b) => a[1].seq - b[1].seq)

  on('ui.render', { component: 'UserMessage' }, ($, e, next) => {
    if (e.props.origin.kind === 'task-notification') return next(e)
    track(e.requestId, 'user', e.props.text ?? '', e.props.onScreen)
    return next(e)
  })

  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    track(e.requestId, 'assistant', e.props.text ?? '', e.props.onScreen)
    return next(e)
  })

  // Right-click a message to mark exactly where you are.
  on('ui.render', { component: 'ContextMenu' }, ($, e, next) => {
    const row = e.props.row
    if (!row || !seen.has(row.requestId)) return next(e)

    const { Button, Text } = $.ui.resolve(e)
    return (
      <Button
        key="pin"
        onPress={() => {
          pinned = row.requestId
          $.ui.toast('Spot remembered. When you ask your next question, it opens in a side panel.')
        }}
      >
        📌 Remember this spot <Text dimColor>for the side panel</Text>
      </Button>
    )
  })

  // Just before the app jumps to the new reply, keep what you were reading.
  on('prompt.submit', async ($, e, next) => {
    const rows = ordered()
    let start = -1

    if (pinned) {
      start = rows.findIndex(([id]) => id === pinned)
    }
    if (start < 0) {
      const visible = rows.findIndex(([, r]) => r.onScreen)
      if (visible >= 0) {
        // The surface says what's on screen (the terminal): the topmost message,
        // unless you were already at the bottom.
        const newest = rows[rows.length - 1]![1]
        const atBottom = !!newest.onScreen && newest.onScreen.last >= newest.onScreen.of - 1
        if (!atBottom) start = visible
      } else {
        // The desktop app doesn't say what's on screen: the last reply.
        let lastUser = -1
        rows.forEach(([, r], i) => { if (r.kind === 'user') lastUser = i })
        start = lastUser >= 0 && lastUser + 1 < rows.length ? lastUser + 1 : lastUser
      }
    }

    pinned = null
    const saved = start >= 0 ? anchorFrom(rows, start) : null
    await update($, anchor, () => saved)
    if (saved && saved.text.trim()) {
      void $.ui.open({ id: PANE, title: TITLE })
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Markdown, Text } = $.ui.resolve(e)
    const saved = await read($, anchor)

    if (!saved) {
      return <Text dimColor>Nothing saved yet. Ask a question and what you were reading shows up here.</Text>
    }

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" gap={1}>
          <Text dimColor>Keep reading here while the new answer is written.</Text>
          <Button
            key="close"
            label="Done"
            onPress={async () => {
              await update($, anchor, () => null)
              await $.ui.close({ id: PANE })
            }}
          />
        </Box>
        <Markdown text={saved.text} />
      </Box>
    )
  })

  // If you close the panel, a button above the prompt brings it back.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const saved = await read($, anchor)
    if (!saved || e.props.hasSurvey) return next(e)
    if ((await $.ui.panes()).some(p => p.id === PANE)) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="row" gap={1}>
        <Button key="open" label="📖 Back to where I was" onPress={() => $.ui.open({ id: PANE, title: TITLE })} />
        {saved.label ? <Text dimColor>“{saved.label}”</Text> : null}
        <Button key="dismiss" label="✕" onPress={() => update($, anchor, () => null)} />
      </Box>
    )
  })

  on('ui.close', { id: PANE }, async ($, e, next) => {
    const result = await next(e)
    $.ui.invalidate('ui.render')
    return result
  })
}
