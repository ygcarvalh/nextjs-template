"use client";

import type { MouseEvent } from "react";
import { Button } from "@/components/ui/button";
import { chooseLocale } from "@/features/preferences/server/preference-actions";
import { useLocaleChoice } from "@/features/preferences/use-preference-choices";
import { BrazilFlag, UnitedStatesFlag } from "@/i18n/components/flags";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/locale";

const FLAGS = { "en-US": UnitedStatesFlag, "pt-BR": BrazilFlag } as const;

export function LanguageToggle({ current }: { current: Locale }) {
  const choose = useLocaleChoice();

  function pick(event: MouseEvent<HTMLButtonElement>, locale: Locale) {
    event.preventDefault();
    choose(locale);
  }

  return (
    <div className="flex items-center gap-1">
      {LOCALES.map((locale) => {
        const Flag = FLAGS[locale];
        const here = locale === current;
        return (
          <form key={locale} action={chooseLocale}>
            <input type="hidden" name="locale" value={locale} />
            <Button
              type="submit"
              variant={here ? "secondary" : "ghost"}
              size="sm"
              onClick={(event) => pick(event, locale)}
              aria-label={`${LOCALE_NAMES[locale]} (${locale.slice(0, 2).toUpperCase()})`}
              title={LOCALE_NAMES[locale]}
              aria-current={here ? "true" : undefined}
            >
              <Flag className="h-3.5 w-5 rounded-sm ring-1 ring-foreground/15" />
              {locale.slice(0, 2).toUpperCase()}
            </Button>
          </form>
        );
      })}
    </div>
  );
}
