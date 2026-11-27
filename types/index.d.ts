export type Anchor = { requestId: string; label: string; text: string }

declare module 'claude-code' {
  interface PluginState {
    'scroll-back': { anchor: Shaped<Anchor | null> }
  }
}
