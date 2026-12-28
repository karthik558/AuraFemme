export function NotFound({ onGoHome }: { onGoHome: () => void }) {
  return (
    <main className="sheet profiles">
      <h1>Page not found</h1>
      <p>This address doesn’t lead to a page in Aura Femme.</p>
      <button onClick={onGoHome}>Return home</button>
    </main>
  )
}
