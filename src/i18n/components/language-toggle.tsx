"use client";

import { Check, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocaleChoice } from "@/features/preferences/use-preference-choices";
import { BrazilFlag, UnitedStatesFlag } from "@/i18n/components/flags";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/locale";
import { useDictionary } from "@/i18n/provider";

const FLAGS = { "en-US": UnitedStatesFlag, "pt-BR": BrazilFlag } as const;
const FLAG_CLASS = "h-3.5 w-5 rounded-sm ring-1 ring-foreground/15";

export function LanguageToggle({ current }: { current: Locale }) {
  const t = useDictionary();
  const choose = useLocaleChoice();
  const CurrentFlag = FLAGS[current];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" size="sm" aria-label={t.chrome.language} />}
      >
        <Languages aria-hidden />
        <CurrentFlag className={FLAG_CLASS} />
        {current.slice(0, 2).toUpperCase()}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LOCALES.map((locale) => {
          const Flag = FLAGS[locale];
          return (
            <DropdownMenuItem
              key={locale}
              onClick={() => choose(locale)}
              aria-current={locale === current ? "true" : undefined}
            >
              <Flag className={FLAG_CLASS} />
              {LOCALE_NAMES[locale]}
              {locale === current ? <Check aria-hidden className="ml-auto" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
