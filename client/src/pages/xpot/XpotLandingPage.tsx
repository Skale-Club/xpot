import { useState, useCallback, useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  Boxes,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  DollarSign,
  MapPinned,
  Mic,
  Navigation,
  Nfc,
  Route,
  Sparkles,
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { consumePostLoginRedirect, getXpotHomePath, rememberPostLoginRedirect, sessionEndedRequested, signInRequested } from "@/lib/xpot";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LanguagePicker } from "@/components/LanguagePicker";
import { PhoneSignIn } from "@/components/PhoneSignIn";
import { GradientTopLine } from "@/components/xpot/GradientTopLine";
import { XpotLogo } from "@/components/xpot/XpotLogo";
import { DocumentationLink } from "@/components/xpot/DocumentationLink";
import { interpolate, translate, useT } from "@/i18n";
import { landingMessages } from "@/i18n/messages/landing";
import { defaultLandingContent } from "@/lib/landingContent";
import type { LandingContentResponse, LandingPageContent } from "@shared/landingContent";
import { LANDING_HERO_IMAGE, publicPagePath } from "@shared/seo";
import { usePublicSeo } from "@/lib/seo";

type LandingT = ReturnType<typeof useT<typeof landingMessages.en>>;

async function getXpotSession(retryOn401 = true): Promise<{
  ok: boolean;
  status: number;
  data: any;
  message: string | undefined;
}> {
  const response = await fetch("/api/xpot/me", { credentials: "include" });
  // Defense against a post-login session/cookie propagation race: retry once.
  if (response.status === 401 && retryOn401) {
    await new Promise((r) => setTimeout(r, 300));
    return getXpotSession(false);
  }
  const payload = await response.json().catch(() => null);
  return {
    ok: response.ok,
    status: response.status,
    data: response.ok ? payload : null,
    message: payload?.message,
  };
}

/** Keeps content visible from first paint, then settles it into place on scroll. */
function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 1, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay }}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mx-auto max-w-2xl space-y-3 text-center">
      <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h2>
      <p className="text-base text-white/55">{sub}</p>
    </div>
  );
}

function LandingBand({
  children,
  tone = "base",
  id,
  className = "",
  contentClassName = "",
}: {
  children: ReactNode;
  tone?: "base" | "alternate";
  id?: string;
  className?: string;
  contentClassName?: string;
}) {
  const alternate = tone === "alternate";

  return (
    <section
      id={id}
      className={`relative py-16 ${alternate ? "border-y border-white/[0.02]" : ""} ${className}`}
      style={alternate ? { background: "linear-gradient(180deg, rgba(255, 255, 255, 0.018) 0%, rgba(148, 163, 184, 0.01) 100%)" } : undefined}
    >
      <div className={`relative mx-auto max-w-6xl px-5 lg:px-8 ${contentClassName}`}>{children}</div>
    </section>
  );
}

function FieldSalesHero({ t }: { t: LandingT }) {
  return (
    <div className="relative w-full lg:h-full">
      <div className="pointer-events-none absolute -inset-8 rounded-[48px] bg-[#5272F2]/10 blur-3xl" />
      <div className="relative aspect-[4/3] overflow-hidden rounded-[30px] border border-white/10 bg-[#0b1020] shadow-[0_30px_80px_rgba(0,0,0,0.55)] lg:h-full lg:aspect-auto">
        <GradientTopLine className="inset-x-10" />
        <img
          src={LANDING_HERO_IMAGE.src}
          srcSet={LANDING_HERO_IMAGE.srcSet}
          sizes={LANDING_HERO_IMAGE.sizes}
          alt={t("heroImageAlt")}
          width={1672}
          height={941}
          loading="eager"
          // Lowercase on purpose: React 18 does not know the camelCase prop.
          {...{ fetchpriority: "high" }}
          className="h-full w-full object-cover object-[75%_center]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070f]/85 via-transparent to-[#05070f]/10" />

        <div className="absolute inset-x-4 bottom-4 flex flex-col gap-2.5 sm:inset-x-5 sm:bottom-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[250px] rounded-2xl border border-white/15 bg-[#070b16]/85 p-3.5 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#A9BCFF]">
              <Route className="h-3.5 w-3.5" />
              {t("heroRouteCardTitle")}
            </div>
            <p className="mt-1.5 text-sm font-semibold text-white">{t("heroRouteCardBody")}</p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-full border border-[#0BB8AF]/25 bg-[#063B3A]/80 px-3 py-2 text-xs font-semibold text-[#79E1D8] shadow-xl backdrop-blur-md sm:self-auto">
            <Navigation className="h-3.5 w-3.5" />
            {t("heroRouteCardBadge")}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Product mockups (drawn with the app's own look, no screenshots) ─────────

function PhoneMock({ content }: { content: LandingPageContent["mockup"] }) {
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      <div className="pointer-events-none absolute -inset-8 rounded-[48px] bg-[#5272F2]/10 blur-3xl" />
      <div className="relative rounded-[40px] border border-white/10 bg-[#0b1020] p-3 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
        <div className="mx-auto mb-3 h-1.5 w-20 rounded-full bg-white/10" />
        <div className="space-y-3 rounded-[30px] bg-[#070b16] p-4">
          {/* Active visit */}
          <div className="space-y-3 rounded-2xl border border-[#5272F2]/25 p-4" style={{ background: "linear-gradient(160deg, rgba(82,114,242,0.15), rgba(11,184,175,0.06))" }}>
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 text-[10px] font-bold uppercase tracking-[0.2em] text-[#93A9FF]">{content.visit}</span>
              <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-[#61D8CE]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0BB8AF]" />
                {content.atDoor}
              </span>
            </div>
            <div className="text-center text-4xl font-extrabold tabular-nums tracking-tight text-white">{content.timer}</div>
            <div className="flex items-center gap-3 rounded-xl bg-black/25 p-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#5272F2]/20 bg-[#5272F2]/10">
                <Building2 className="h-4 w-4 text-[#93A9FF]" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{content.business}</div>
                <div className="truncate text-[11px] text-white/40">{content.address}</div>
              </div>
            </div>
          </div>

          {/* Voice note */}
          <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-white/50">
              <Mic className="h-3.5 w-3.5 text-[#93A9FF]" />
              {content.voice}
            </div>
            <p className="text-xs italic leading-relaxed text-white/70">{content.quote}</p>
          </div>

          {/* Proposed actions */}
          <div className="space-y-2 rounded-2xl border border-[#0BB8AF]/20 bg-[#0BB8AF]/[0.05] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#61D8CE]">
              <Sparkles className="h-3.5 w-3.5" />
              {content.aiFound}
            </div>
            {[
              { icon: DollarSign, label: content.sale, value: content.saleValue },
              { icon: Clock3, label: content.followUp, value: "" },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-2.5 rounded-xl bg-black/25 px-3 py-2">
                <Icon className="h-3.5 w-3.5 shrink-0 text-white/50" />
                <span className="min-w-0 flex-1 text-xs font-medium leading-snug text-white/85">{label}</span>
                {value && <span className="text-xs font-semibold tabular-nums text-[#61D8CE]">{value}</span>}
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0BB8AF]/20 text-[#61D8CE]" aria-label={content.confirm}>
                  <Check className="h-3.5 w-3.5" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function XpotLandingPage() {
  const [, setLocation] = useLocation();
  const t = useT(landingMessages);
  const landingQuery = useQuery<LandingContentResponse>({ queryKey: ["/api/landing", t.lang] });
  const content = landingQuery.data?.content ?? defaultLandingContent(t.lang);
  usePublicSeo("home");
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [error, setError] = useState("");
  // The dialog opened because a session ended (?ended=1 with a page to return to): it says so, not "create your account".
  const [sessionEnded, setSessionEnded] = useState(false);

  const handleDialogChange = (open: boolean) => {
    setIsLoginOpen(open);
    if (!open) {
      setError("");
      setSessionEnded(false);
    }
  };

  const { data: me } = useQuery<any>({
    queryKey: ["/api/xpot/me"],
    retry: false,
  });

  const openXpotWorkspace = useCallback(async () => {
    const result = await getXpotSession();
    if (!result.ok) {
      setError(result.message || translate(landingMessages, "sessionDenied"));
      return false;
    }
    queryClient.setQueryData(["/api/xpot/me"], result.data);
    // An AI app sent the user here to sign in before approving it: hand them
    // back to the consent screen (served by the API, so a full load).
    const pending = consumePostLoginRedirect();
    if (pending) {
      window.location.assign(pending);
      return true;
    }
    setLocation(getXpotHomePath());
    setIsLoginOpen(false);
    return true;
  }, [setLocation]);

  useEffect(() => {
    // ?next= comes from /oauth/authorize or an expired session: keep it across
    // the sign-in and open the dialog straight away. ?signin=1 (/login, "Go to
    // sign-in") opens it with nowhere in particular to return to.
    const hasNext = rememberPostLoginRedirect();
    if (hasNext || signInRequested(window.location.search)) {
      setSessionEnded(hasNext && sessionEndedRequested(window.location.search));
      window.history.replaceState(null, "", window.location.pathname);
      setIsLoginOpen(true);
    }
  }, []);

  useEffect(() => {
    // If /login bounced us back here with an auth error stashed in
    // sessionStorage (cancelled Google flow, expired session, etc.) — surface
    // it and open the dialog so the user can retry without hunting for a button.
    try {
      const stashed = sessionStorage.getItem("xpot_auth_error");
      if (stashed) {
        sessionStorage.removeItem("xpot_auth_error");
        setError(stashed);
        setIsLoginOpen(true);
      }
    } catch {
      // sessionStorage can throw in private mode — ignore.
    }
  }, []);

  const goToApp = () => setLocation(getXpotHomePath());
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  const primaryCta = me ? (
    <Button
      onClick={goToApp}
      className="xpot-brand-cta group flex h-12 items-center justify-center gap-2 rounded-xl px-7 text-sm font-semibold text-white transition-all"
    >
      {content.account.authenticatedCta}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </Button>
  ) : (
    <Button
      onClick={() => setIsLoginOpen(true)}
      className="xpot-brand-cta group flex h-12 items-center justify-center gap-2 rounded-xl px-7 text-sm font-semibold text-white transition-all"
      data-testid="landing-get-started"
    >
      {content.account.primaryCta}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </Button>
  );

  const toolVisuals = [
    { icon: Route, tone: "text-[#8FA8FF] bg-[#5272F2]/10 border-[#5272F2]/20", screenshot: "/landing/product/route-mobile-clean.webp", productPhoto: false, imageClass: "object-cover object-top" },
    { icon: MapPinned, tone: "text-[#61D8CE] bg-[#0BB8AF]/10 border-[#0BB8AF]/20", screenshot: "/landing/product/visit-mobile-clean.webp", productPhoto: false, imageClass: "object-cover object-top" },
    { icon: Boxes, tone: "text-[#8FA8FF] bg-[#5272F2]/10 border-[#5272F2]/20", screenshot: "/landing/product/sales-mobile-clean.webp", productPhoto: false, imageClass: "object-cover object-top sm:origin-top sm:-translate-y-[3%] sm:scale-[0.94] sm:object-contain" },
    { icon: Nfc, tone: "text-[#61D8CE] bg-[#0BB8AF]/10 border-[#0BB8AF]/20", screenshot: "/landing/product/nfc-stands-barbershop.webp", productPhoto: true, imageClass: "object-cover object-[48%_center] brightness-[0.72] saturate-[0.82]" },
  ];
  // The screen prints are the app in English: beside Portuguese or Spanish text they read as another product. On a phone
  // they go above the text at full width, cropped from the top, so they can be read. The photo of the stands, which has no
  // words, stays everywhere.
  const showPrints = t.lang === "en";
  const tools = content.tools.cards.map((card, index) => ({
    ...card,
    ...(toolVisuals[index] ?? toolVisuals[0]),
  }));

  const fieldFlow = [
    t("fieldFlow1"),
    t("fieldFlow2"),
    t("fieldFlow3"),
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-hidden text-white selection:bg-[#5272F2]/30" style={{ background: "linear-gradient(160deg, #05070f 0%, #080c18 50%, #040810 100%)" }}>
        <div
          className="pointer-events-none fixed inset-0 opacity-[0.03]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)", backgroundSize: "32px 32px" }}
        />
        <div className="pointer-events-none absolute left-1/4 top-0 -z-0 h-[480px] w-[480px] rounded-full bg-[#5272F2]/10 blur-[130px]" />

        {/* Header: the bar spans the window, its content the page width. */}
        <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-[#05070f]/85 shadow-[0_12px_32px_rgba(0,0,0,0.2)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
            <button onClick={() => (me ? goToApp() : window.scrollTo({ top: 0, behavior: "smooth" }))} className="flex items-center" aria-label="Xpot">
              <XpotLogo className="h-8 w-auto" decorative />
            </button>

            <nav className="hidden items-center gap-6 text-sm text-white/55 md:flex" aria-label={t("navSections")}>
              <button type="button" onClick={() => scrollTo("audience")} className="transition-colors hover:text-white">{content.navigation.audience}</button>
              <button type="button" onClick={() => scrollTo("how")} className="transition-colors hover:text-white">{content.navigation.how}</button>
              <button type="button" onClick={() => scrollTo("faq")} className="transition-colors hover:text-white">{content.navigation.faq}</button>
            </nav>

            <div className="flex items-center gap-2">
              <LanguagePicker compact />
              {me ? (
                <Button
                  onClick={goToApp}
                  variant="ghost"
                  size="sm"
                  className="flex items-center gap-1.5 rounded-xl border border-[#5272F2]/30 bg-[#5272F2]/10 px-4 py-2 text-sm font-semibold text-[#9BB0FF] transition-all hover:bg-[#5272F2]/20 hover:text-[#BEC9FF]"
                >
                  {content.account.dashboard}
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Dialog open={isLoginOpen} onOpenChange={handleDialogChange}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/90 transition-all hover:border-white/20 hover:bg-white/10 hover:text-white">
                      {content.account.signIn}
                    </Button>
                  </DialogTrigger>

                  <DialogContent
                    className="w-[92%] max-w-md gap-0 overflow-y-auto rounded-2xl border-white/10 bg-[#070b16]/95 p-5 text-white shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl [&>button]:right-3 [&>button]:top-3 [&>button]:bg-transparent sm:p-7"
                    onPointerDownOutside={(event) => {
                      const target = event.detail.originalEvent.target;
                      if (target instanceof Element && target.closest("[data-country-code-picker-popup]")) event.preventDefault();
                    }}
                  >
                    <GradientTopLine glow />

                    <DialogHeader className="relative space-y-0 pb-5 text-center sm:text-center">
                      <div className="flex items-center justify-center">
                        <XpotLogo className="h-9 w-auto -translate-y-1.5" />
                      </div>
                      <DialogTitle className="sr-only">{sessionEnded ? content.account.signIn : content.account.welcomeTitle}</DialogTitle>
                      <DialogDescription className="mx-auto mt-4 max-w-sm text-center text-sm leading-6 text-white/55" data-testid={sessionEnded ? "session-ended" : undefined}>
                        {sessionEnded ? t("sessionEnded") : content.account.welcomeSub}
                      </DialogDescription>
                    </DialogHeader>

                    {error && (
                      <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-center text-sm text-red-300">{error}</div>
                    )}
                    <PhoneSignIn onSignedIn={openXpotWorkspace} />
                    <p className="mt-5 text-center text-xs leading-relaxed text-white/45">
                      <span className="block">{content.account.agreementBefore}</span>
                      <span className="mt-0.5 inline-flex whitespace-nowrap">
                        <Link href={publicPagePath("terms", t.lang)} className="text-white/70 underline-offset-2 hover:underline">{content.footer.termsLabel}</Link>
                        <span className="whitespace-pre"> {content.account.agreementAnd} </span>
                        <Link href={publicPagePath("privacy", t.lang)} className="text-white/70 underline-offset-2 hover:underline">{content.footer.privacyLabel}</Link>
                        {content.account.agreementAfter}
                      </span>
                    </p>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>
        </header>

        <main className="relative pt-[6.5rem] sm:pt-[7.5rem] lg:pt-[8.5rem]">
          {/* Keep the original open composition; the photo remains a focused proof point. */}
          <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-5 pb-16 lg:grid-cols-12 lg:items-stretch lg:gap-10 lg:px-8">
            <div className="space-y-6 text-center lg:col-span-6 lg:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5272F2]/25 bg-[#5272F2]/[0.07] px-3.5 py-1.5 text-xs font-semibold text-[#8FB3FF] sm:text-sm">
                <MapPinned className="h-3.5 w-3.5" />
                {content.hero.badge}
              </div>

              <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {content.hero.titleLine1}
                <br />
                <span className="xpot-brand-gradient-text bg-clip-text text-transparent">{content.hero.titleLine2}</span>
              </h1>

              <p className="mx-auto max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg lg:mx-0">{content.hero.body}</p>

              <div className="flex flex-col justify-center gap-3.5 pt-2 sm:flex-row lg:justify-start">
                {primaryCta}
                <Button
                  variant="outline"
                  onClick={() => scrollTo("how")}
                  className="h-12 rounded-xl border-white/10 bg-white/5 px-7 text-sm font-semibold text-white transition-all hover:bg-white/10"
                >
                  {content.hero.secondaryCta}
                </Button>
              </div>
              {!me && <p className="text-xs text-white/45">{content.hero.accessNote}</p>}
            </div>

            <motion.div
              className="lg:col-span-6 lg:h-full"
              initial={{ opacity: 1, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
            >
              <FieldSalesHero t={t} />
            </motion.div>
          </section>

          {/* Who Xpot is for: a few hours a week or full-time field sales. */}
          <LandingBand id="audience" tone="alternate" className="scroll-mt-24" contentClassName="space-y-12">
            <Reveal>
              <SectionHeading title={content.audience.title} sub={content.audience.subtitle} />
            </Reveal>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-5">
              {content.audience.cards.map(({ imageUrl, title, body }, index) => (
                <Reveal key={title} delay={index * 0.08}>
                  <article className="h-full overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.035] sm:flex md:block">
                    <div className="relative aspect-[2/1] overflow-hidden border-b border-white/[0.07] bg-[#080d19] sm:aspect-auto sm:min-h-[190px] sm:w-64 sm:shrink-0 sm:border-b-0 sm:border-r md:aspect-[16/10] md:min-h-0 md:w-full md:border-b md:border-r-0">
                      <img
                        src={imageUrl}
                        alt=""
                        width={800}
                        height={600}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080d19]/35 via-transparent to-transparent" />
                    </div>
                    <div className="min-w-0 p-5 sm:self-center md:self-auto md:p-6 lg:p-7">
                      <h2 className="text-base font-bold text-white">{title}</h2>
                      <p className="mt-2 text-sm leading-relaxed text-white/55">{body}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </LandingBand>

          {/* Product proof: the photo establishes the job; this shows how Xpot supports it. */}
          <LandingBand>
            <div className="grid grid-cols-1 items-center gap-12 rounded-[28px] border border-white/[0.07] bg-white/[0.025] p-6 sm:p-10 md:grid-cols-2 md:gap-10 lg:gap-16 lg:p-12">
              <Reveal className="order-2 md:order-1">
                <PhoneMock content={content.mockup} />
              </Reveal>
              <Reveal className="order-1 md:order-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#8FA8FF]">
                  <Navigation className="h-4 w-4" />
                  {t("fieldEyebrow")}
                </div>
                <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">{t("fieldTitle")}</h2>
                <p className="mt-4 text-base leading-relaxed text-white/60">{t("fieldBody")}</p>
                <ul className="mt-7 space-y-4">
                  {fieldFlow.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-white/75">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5272F2]/15 text-[#9BB0FF]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </LandingBand>

          {/* The workflow and feature detail live together to avoid repeating the same four stages. */}
          <LandingBand id="how" tone="alternate" className="scroll-mt-24" contentClassName="space-y-12 lg:space-y-16">
            <Reveal>
              <SectionHeading title={content.how.title} sub={content.how.subtitle} />
            </Reveal>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {tools.map(({ icon: Icon, title, items, tone, screenshot, productPhoto, imageClass }, i) => {
                const hasImage = productPhoto || showPrints;
                return (
                <Reveal key={title} delay={i * 0.08} className="h-full">
                  <article className={`grid h-full overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.035] transition-colors hover:border-white/[0.12] hover:bg-white/[0.05] sm:flex ${hasImage ? "sm:h-[400px] lg:h-[360px] xl:h-[380px]" : "sm:h-auto"} ${productPhoto ? "grid-cols-[38%_minmax(0,1fr)]" : "grid-cols-1"}`}>
                    <div className={`relative overflow-hidden border-white/[0.07] bg-[#070b16] sm:aspect-[5/8] sm:h-full sm:min-h-0 sm:w-auto sm:shrink-0 sm:border-b-0 sm:border-r ${productPhoto ? "min-h-[170px] border-r" : "h-72 border-b"} ${hasImage ? "" : "hidden"}`}>
                      <img
                        src={screenshot}
                        alt={productPhoto ? title : `${title}: mobile screen with demo data`}
                        width={productPhoto ? 960 : 520}
                        height={productPhoto ? 720 : 832}
                        loading="lazy"
                        decoding="async"
                        className={`absolute inset-0 h-full w-full ${imageClass}`}
                      />
                    </div>

                    <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-5 xl:p-6">
                      <div className="mb-4 flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#5272F2]/30 bg-[#5272F2]/10 text-sm font-bold text-[#9BB0FF]">{i + 1}</span>
                        <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${tone}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                      </div>
                      <h3 className="text-base font-bold leading-snug text-white sm:text-lg">{title}</h3>
                      <ul className="mt-4 space-y-2.5">
                        {items.map((item) => (
                          <li key={item} className="flex gap-2.5 text-xs leading-relaxed text-white/65 sm:text-sm">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-white/30" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                </Reveal>
                );
              })}
            </div>
          </LandingBand>

          {/* FAQ */}
          <LandingBand id="faq" className="scroll-mt-24" contentClassName="space-y-12">
            <Reveal><SectionHeading title={content.faq.title} sub={content.faq.subtitle} /></Reveal>
            <div className="mx-auto max-w-3xl divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {content.faq.items.map((item, index) => (
                <Reveal key={item.id} delay={Math.min(index * 0.04, 0.2)}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-base font-semibold text-white/90 marker:content-none sm:text-lg">
                      <span>{item.question}</span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.035] text-white/45 transition-colors group-open:border-[#5272F2]/35 group-open:text-[#9BB0FF]">
                        <ChevronDown className="h-4 w-4 transition-transform duration-300 group-open:rotate-180" />
                      </span>
                    </summary>
                    <p className="max-w-2xl pb-6 pr-12 text-sm leading-7 text-white/55 sm:text-base">{item.answer}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </LandingBand>

          {/* Call to action */}
          <LandingBand tone="alternate">
            <Reveal>
              <section id="cta" className="relative mx-auto max-w-4xl scroll-mt-24 overflow-hidden rounded-2xl border border-[#5272F2]/20 bg-[linear-gradient(100deg,rgba(82,114,242,0.12),rgba(11,184,175,0.08),rgba(82,114,242,0.1))] p-8 text-center sm:p-12">
              <GradientTopLine className="inset-x-14" />
              <img
                src="/landing/cta-route-map-v2.webp"
                alt=""
                width={1600}
                height={533}
                loading="lazy"
                decoding="async"
                className="xpot-cta-search-map pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 brightness-95 contrast-90 saturate-50"
              />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,rgba(5,7,15,0.42),rgba(6,14,26,0.24),rgba(5,7,15,0.38))]" />
              <div className="relative z-10 space-y-6">
                <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">{content.cta.title}</h2>
                <p className="mx-auto max-w-xl text-sm leading-relaxed text-white/65 sm:text-base lg:text-lg">{content.cta.body}</p>
                <div className="mx-auto max-w-xs pt-2">
                  {me ? (
                    <Button onClick={goToApp} className="xpot-brand-cta flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white transition-all">
                      {content.account.authenticatedCta}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button onClick={() => setIsLoginOpen(true)} className="xpot-brand-cta h-12 w-full rounded-xl text-sm font-semibold text-white transition-all">
                      {content.cta.button}
                    </Button>
                  )}
                </div>
              </div>
              </section>
            </Reveal>
          </LandingBand>
        </main>

        <footer className="relative border-t border-white/[0.06] py-10 text-center text-sm text-white/50">
          <div className="flex items-center justify-center">
            <XpotLogo className="h-8 w-auto" />
          </div>
          <p className="mt-3 font-medium text-white/60">{content.footer.tagline}</p>
          <p className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-2 px-4">
            <Link href={publicPagePath("privacy", t.lang)} className="transition-colors hover:text-white">{content.footer.privacyLabel}</Link>
            <span aria-hidden>·</span>
            <Link href={publicPagePath("terms", t.lang)} className="transition-colors hover:text-white">{content.footer.termsLabel}</Link>
            <span aria-hidden>·</span>
            <DocumentationLink className="transition-colors hover:text-white" />
          </p>
          <p className="mt-2">{interpolate(content.footer.rights, { year: new Date().getFullYear() })}</p>
        </footer>
      </div>
    </MotionConfig>
  );
}
