export function Badge({ posted }: { posted: boolean }) {
  return (
    <span className={`status ${posted ? "posted" : "pending"}`}>
      <span className="status-dot" />
      {posted ? "Posted" : "Not yet posted"}
    </span>
  );
}
