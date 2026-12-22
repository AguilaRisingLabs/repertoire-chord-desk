import { SignInButton } from "@/components/InternetIdentity";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const SIGN_OUT_CLASS =
  "rounded-md px-2 py-1 text-sm font-medium text-foreground transition-smooth hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60";

/** Shared app shell: sticky wordmark header, content column, quiet footer. */
export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card shadow-subtle">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-8">
          <Link
            to="/"
            data-ocid="nav.home_link"
            className="flex items-center gap-2 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <span className="font-display text-xl font-semibold tracking-tight text-foreground">
              Repertoire Desk
            </span>
            <span
              aria-hidden="true"
              className="size-3 rounded-[2px] bg-primary"
            />
          </Link>
          <SignInButton className={SIGN_OUT_CLASS} />
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-3xl px-8 py-6">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()}. Built with love using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noreferrer"
              className="text-primary underline-offset-4 hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
