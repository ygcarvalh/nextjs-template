import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chooseLocale } from "@/features/preferences/server/preference-actions";
import { LanguageToggle } from "@/i18n/components/language-toggle";
import { enUS } from "@/i18n/dictionaries/en-US";
import { LOCALE_NAMES } from "@/i18n/locale";

const reload = vi.fn();
vi.mock("@/features/preferences/server/preference-actions", () => ({
  chooseLocale: vi.fn().mockResolvedValue(undefined),
}));

async function openMenu() {
  await userEvent.click(screen.getByRole("button", { name: enUS.chrome.language }));
}

describe("LanguageToggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("location", { reload });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the current language on the one button", () => {
    render(<LanguageToggle current="pt-BR" />);

    expect(screen.getByRole("button", { name: enUS.chrome.language })).toHaveTextContent("PT");
  });

  it("offers every language it ships, by its own name", async () => {
    render(<LanguageToggle current="en-US" />);
    await openMenu();

    for (const name of Object.values(LOCALE_NAMES)) {
      expect(await screen.findByRole("menuitem", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("menuitem", { name: /brazil/i })).not.toBeInTheDocument();
  });

  it("marks the current language", async () => {
    render(<LanguageToggle current="pt-BR" />);
    await openMenu();

    expect(await screen.findByRole("menuitem", { name: "Português" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("menuitem", { name: "English" })).not.toHaveAttribute("aria-current");
  });

  it("stores the choice and renders the page again in it", async () => {
    render(<LanguageToggle current="en-US" />);
    await openMenu();

    await userEvent.click(await screen.findByRole("menuitem", { name: "Português" }));

    expect(vi.mocked(chooseLocale).mock.calls[0][0].get("locale")).toBe("pt-BR");
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<LanguageToggle current="en-US" />);

    await expect(axe(container)).resolves.toHaveNoViolations();
  });
});
