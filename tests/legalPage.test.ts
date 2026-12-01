import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Router } from "wouter";
import { I18nProvider } from "@/i18n";

const { useQuery } = vi.hoisted(() => ({ useQuery: vi.fn() }));
vi.mock("@tanstack/react-query", () => ({ useQuery }));

let LegalPage: typeof import("@/pages/legal/LegalPage").LegalPage;

function renderPage(doc: "delete-account" | "privacy", pathname: string) {
  vi.stubGlobal("window", { location: { pathname } });
  return renderToStaticMarkup(
    createElement(Router, { ssrPath: pathname },
      createElement(I18nProvider, { children: createElement(LegalPage, { doc }) }),
    ),
  );
}

describe("public account deletion", () => {
  const supportPhone = "+15085550100";

  beforeEach(async () => {
    vi.stubGlobal("React", React);
    useQuery.mockReset();
    ({ LegalPage } = await import("@/pages/legal/LegalPage"));
  });

  afterEach(() => vi.unstubAllGlobals());

  it("offers a prefilled local-language request through the configured support channel", () => {
    useQuery.mockReturnValue({ isSuccess: true, data: { supportWhatsapp: supportPhone } });
    const html = renderPage("delete-account", "/pt/delete-account");

    expect(useQuery).toHaveBeenCalledOnce();
    expect(useQuery).toHaveBeenCalledWith(expect.objectContaining({ queryKey: ["/api/auth/phone/config"] }));
    expect(html).toContain("Excluir sua conta Xpot");
    expect(html).toContain("Pedir exclusão pelo WhatsApp");
    expect(html).toContain(`href="https://wa.me/15085550100?text=${encodeURIComponent("Olá, quero excluir minha conta Xpot e os dados associados.")}"`);
  });

  it.each([
    { isSuccess: true, data: { supportWhatsapp: null } },
    { isSuccess: true, data: { supportWhatsapp: "invalid" } },
    { isSuccess: false, data: { supportWhatsapp: supportPhone } },
  ])("offers a retry when the request channel cannot be verified", (query) => {
    useQuery.mockReturnValue(query);
    const html = renderPage("delete-account", "/es/delete-account");

    expect(html).toContain("no está disponible en este momento");
    expect(html).toContain("Volver a intentar");
    expect(html).not.toContain("https://wa.me/");
  });

  it("links the privacy policy to the localized public request page", () => {
    useQuery.mockReturnValue({ isSuccess: true, data: { supportWhatsapp: null } });
    const html = renderPage("privacy", "/pt/privacy");

    expect(html).toContain('href="/pt/delete-account"');
    expect(html).toContain("Excluir conta");
  });
});
