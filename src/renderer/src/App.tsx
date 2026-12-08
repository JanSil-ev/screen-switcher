import { useState } from 'react'

type DisplayMode = 'monitor' | 'duplicate' | 'extend'

const modes: { id: DisplayMode; label: string }[] = [
  { id: 'monitor', label: 'Только монитор' },
  { id: 'duplicate', label: 'Дублировать на ТВ' },
  { id: 'extend', label: 'Расширить экран' }
]

function ModeIcon({ mode }: { mode: DisplayMode }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {mode === 'monitor' && (
        <>
          <rect x="3" y="4" width="18" height="13" rx="1.5" />
          <path d="M12 17v4M8 21h8" />
        </>
      )}

      {mode === 'duplicate' && (
        <>
          <rect x="8" y="3" width="13" height="11" rx="1.5" />
          <rect x="3" y="10" width="13" height="11" rx="1.5" />
        </>
      )}

      {mode === 'extend' && (
        <>
          <rect x="2" y="4" width="8" height="14" rx="1.3" />
          <rect x="14" y="4" width="8" height="14" rx="1.3" />
          <path d="M8 21h8M12 18v3" />
        </>
      )}
    </svg>
  )
}

function App(): React.JSX.Element {
  const [activeMode, setActiveMode] = useState<DisplayMode | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const switchDisplay = async (mode: DisplayMode): Promise<void> => {
    setBusy(true)
    setError('')

    try {
      await window.api.setDisplayMode(mode)
      setActiveMode(mode)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось переключить экраны')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="widget">
      <section className="panel" aria-label="Переключение экранов" title={error}>
        <div className="mode-list">
          {modes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={`mode-button ${activeMode === mode.id ? 'active' : ''}`}
              aria-label={mode.label}
              title={mode.label}
              disabled={busy}
              onClick={() => void switchDisplay(mode.id)}
            >
              <ModeIcon mode={mode.id} />
            </button>
          ))}
        </div>

        <span className="sr-only" aria-live="polite">
          {error}
        </span>
      </section>
    </main>
  )
}

export default App
