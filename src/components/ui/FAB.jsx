import "./FAB.css";

/* ─────────────────────────────────────────────────────────────────────────────
   FAB (Floating Action Button)
   Visible only on mobile (≤640 px). Triggers the sell modal.
───────────────────────────────────────────────────────────────────────────── */

function FAB({ onClick }) {
  return (
    <button className="fab" onClick={onClick} aria-label="Mettre un article en vente">
      +
    </button>
  );
}

export default FAB;
