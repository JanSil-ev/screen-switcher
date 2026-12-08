export {}

declare global {
  interface Window {
    api: {
      setDisplayMode: (mode: 'monitor' | 'duplicate' | 'extend') => Promise<void>
    }
  }
}
