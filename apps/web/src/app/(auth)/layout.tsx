import Link from "next/link";
import type { ReactNode } from "react";
import "../auth.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="brandbar">
        <Link className="name" href="/">
          Web App
        </Link>
      </header>
      <main className="auth-wrap">{children}</main>
    </>
  );
}
