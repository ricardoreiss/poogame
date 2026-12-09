export default function SelectionHeader() {
  return (
    <header className="topbar topbar-selection">
      <a
        className="brand"
        href="/"
        aria-label="Arena Unifespers"
        onClick={(event) => event.preventDefault()}
      >
        <img
          className="brand-logo"
          src="/arena-unifespers-logo.png?v=4"
          alt="Arena Unifespers"
        />
      </a>
      <div className="topbar-status">
        <span className="online-dot" />
        <span>MODO LOCAL</span>
      </div>
    </header>
  )
}
