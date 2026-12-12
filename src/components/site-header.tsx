import Link from "next/link";
import type { ReactNode } from "react";
import { ModeToggle } from "@/components/mode-toggle";

export function SiteHeader({
  children,
  start,
  navLabel,
  brand,
  brandHref = "/",
  themeToggle = true,
}: {
  children?: ReactNode;
  start?: ReactNode;
  navLabel: string;
  brand: string;
  brandHref?: string;
  themeToggle?: boolean;
}) {
  return (
    <header className="border-b">
      <nav aria-label={navLabel} className="flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-4">
          <Link href={brandHref} className="font-semibold">
            {brand}
          </Link>
          {start}
        </div>
        <div className="flex items-center gap-2">
          {children}
          {themeToggle ? <ModeToggle /> : null}
        </div>
      </nav>
    </header>
  );
}
