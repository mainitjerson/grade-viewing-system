import Link from "next/link";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="Grade Portal home">
      <span className="brand-seal">
        <span>BSU</span>
        <small>1904</small>
      </span>
      <span className="brand-words">
        <strong>Grade Portal</strong>
      </span>
    </Link>
  );
}
