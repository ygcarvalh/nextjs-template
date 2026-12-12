import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/features/auth/server";
import { LanguageToggle } from "@/i18n/components/language-toggle";
import { getDictionary, getLocale } from "@/i18n/server";
import { cn } from "@/lib/utils";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [t, locale, session] = await Promise.all([getDictionary(), getLocale(), getSession()]);

  return (
    <>
      <SiteHeader
        navLabel={t.chrome.mainNavigation}
        brand={t.chrome.brand}
        brandHref={session ? "/notes" : "/"}
      >
        <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          {t.chrome.signIn}
        </Link>
        <LanguageToggle current={locale} />
      </SiteHeader>
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter t={t} />
    </>
  );
}
