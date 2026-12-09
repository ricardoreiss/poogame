interface CharactersUnavailableScreenProps {
  error: string | null
  busy: boolean
  onRetry: () => void
}

export default function CharactersUnavailableScreen({
  error,
  busy,
  onRetry,
}: CharactersUnavailableScreenProps) {
  return (
    <main className="app-shell centered-state">
      <div className="loading-mark error-mark" aria-hidden="true">!</div>
      <h1>Não foi possível carregar o jogo</h1>
      <p className="error-copy">{error ?? 'O catálogo de personagens está vazio.'}</p>
      <button
        className="button button-primary"
        type="button"
        disabled={busy}
        onClick={onRetry}
      >
        Tentar novamente
      </button>
    </main>
  )
}
