import Link from "next/link";

// Custom 404 page — shown when a route doesn't exist.
// Consistent with the site's design language.

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="text-6xl font-bold text-muted-foreground/30 mb-4">404</div>
      <h1 className="text-xl font-bold text-foreground mb-2">Page Not Found</h1>
      <p className="text-sm text-muted-foreground mb-6 max-w-md">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="flex gap-3">
        <Link
          href="/"
          className="bg-primary text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90"
        >
          Go Home
        </Link>
        <Link
          href="/app"
          className="border border-border px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-accent"
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}
