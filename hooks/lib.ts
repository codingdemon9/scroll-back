import type { Anchor } from '../types'

export type OnScreen = { first: number; last: number; of: number }
export type Seen = { seq: number; kind: 'user' | 'assistant'; text: string; onScreen?: OnScreen }

export const snippet = (text: string) => {
  const line = text.replace(/[#*`>_\[\]]/g, '').replace(/\s+/g, ' ').trim()
  return line.length > 40 ? `${line.slice(0, 40)}…` : line
}

// From one message to the end of that exchange (up to the next question you asked).
export const anchorFrom = (rows: [string, Seen][], start: number): Anchor | null => {
  const first = rows[start]
  if (!first) return null
  const parts: string[] = []
  for (let i = start; i < rows.length; i++) {
    const [, r] = rows[i]!
    if (i > start && r.kind === 'user') break
    parts.push(r.kind === 'user' ? `**You asked:**\n\n${r.text}` : r.text)
  }
  return {
    requestId: first[0],
    label: snippet(first[1].text),
    text: parts.join('\n\n').slice(0, 90000),
  }
}

