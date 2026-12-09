export default function LoadingScreen() {
  return (
    <main className="app-shell centered-state splash-screen">
      <img
        className="splash-logo"
        src="/arena-unifespers-logo.png?v=4"
        alt="Arena Unifespers"
      />
      <div className="splash-loading">
        <span className="splash-spinner" aria-hidden="true" />
        <p>Carregando o elenco...</p>
      </div>
    </main>
  )
}
