import Link from "next/link";

export default function NotFound() {
  return (
    <main className="paste-page not-found-state">
      <div className="not-found-icon" aria-hidden="true">· · ·</div>
      <h1>This paste has wandered off.</h1>
      <p>It may have expired, reached its view limit, or the link may not be quite right.</p>
      <Link href="/">Make a new paste</Link>
    </main>
  );
}
