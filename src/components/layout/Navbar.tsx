import { useState, useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslation, Language } from "../providers/LanguageContext";
import { PlusIcon, GlobeIcon, ChevronDownIcon } from "../ui/icons";
import type { View } from "../../App";

// The mark is two layers of the same size: the orange orb, and the black "e."
// which turns white on a dark bar. As one image it could not do that — the
// invert that flipped the old black gear turns the orange blue.
// Sized in px rather than with aspect-ratio, which Safari 14 does not have.
const MARK_RATIO = 254 / 146;
function BrandMark({ onDark, height }: { onDark: boolean; height: number }) {
  return (
    <span className="relative block shrink-0" style={{ height, width: height * MARK_RATIO }}>
      <img src="/jupiter-mark-orb.webp" alt="" className="absolute inset-0 w-full h-full" />
      <img
        src="/jupiter-mark-ink.webp"
        alt=""
        className="absolute inset-0 w-full h-full transition-[filter] duration-300"
        // invert(0), not none, on cream: the filter is then set up when the
        // page loads instead of on the first dark section, where it stalled
        // the scroll in the middle of the 3D section.
        style={{ filter: `invert(${onDark ? 1 : 0})` }}
      />
    </span>
  );
}

export default function Navbar({
  isLoaded,
  currentView,
  onViewChange
}: { 
  isLoaded: boolean;
  currentView: View;
  onViewChange: (view: View) => void;
}) {
  const { language, setLanguage, t } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [othersOpen, setOthersOpen]         = useState(false);
  const [mobileOthersOpen, setMobileOthersOpen] = useState(false);
  const [langOpen, setLangOpen]             = useState(false);
  const [isDark, setIsDark]                 = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const othersRef = useRef<HTMLLIElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const currentViewRef = useRef(currentView);

  // Keep ref in sync with prop
  useEffect(() => {
    currentViewRef.current = currentView;
    // Force light mode on any non-home page
    if (currentView !== "home") {
      setIsDark(false);
    }
  }, [currentView]);

  const navItems = [
    { label: t("home"), view: "home" as const },
    { label: t("order"), view: "order" as const },
    { label: t("products"), view: "products" as const },
    { label: t("about_us"), view: "about" as const },
  ];

  const otherItems = [
    { view: "blog" as const, label: t("blog") },
    { view: "resources" as const, label: t("resources") },
    { view: "sustainability" as const, label: t("sustainability") },
  ];
  const onOtherPage = otherItems.some((item) => item.view === currentView);

  const handleItemClick = (view: View | "products") => {
    if (view === "products") {
      onViewChange("home");
      setTimeout(() => {
        const el = document.getElementById("cases-section");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 150);
    } else if (view === "home") {
      if (currentView !== "home") {
        onViewChange("home");
        window.scrollTo(0, 0);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else {
      if (currentView === view) return;
      onViewChange(view);
      window.scrollTo(0, 0);
    }
  };

  // The menu is a fixed full-screen overlay; without this the page scrolls
  // underneath it and the visitor returns to a different position than they left.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [mobileMenuOpen]);

  // Dropdowns close on a press anywhere outside them, or Escape. Not a
  // fixed inset-0 backdrop: GSAP leaves a transform on the nav, which makes
  // "fixed" relative to the nav, so a backdrop only covered the bar itself and
  // a click on the page left the menu open.
  useEffect(() => {
    if (!othersOpen && !langOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!othersRef.current?.contains(target)) setOthersOpen(false);
      if (!langRef.current?.contains(target)) setLangOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOthersOpen(false); setLangOpen(false); }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [othersOpen, langOpen]);

  useEffect(() => {
    if (!isLoaded) return;
    
    // Initial fade in
    gsap.fromTo(navRef.current,
      { yPercent: -200, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.7, delay: 2.5, ease: "power3.out" }
    );

    // Hide/Show on scroll logic using GSAP for perfect sync with Lenis
    const showAnim = gsap.to(navRef.current, {
      yPercent: -200,
      opacity: 0,
      paused: true,
      duration: 0.3,
      ease: "power2.inOut"
    });

    const hideShowTrigger = ScrollTrigger.create({
      start: "top top",
      end: "max",
      onUpdate: (self) => {
        if (self.direction === 1 && self.scroll() > 80) {
          showAnim.play(); // scrolling down: hide
        } else {
          showAnim.reverse(); // scrolling up: show
        }
      }
    });

    // Detect when overlapping a dark section
    const darkSections = document.querySelectorAll('.section-dark');
    const darkTriggers: globalThis.ScrollTrigger[] = [];
    
    darkSections.forEach(section => {
      darkTriggers.push(ScrollTrigger.create({
        trigger: section,
        start: "top 64px", // When top of section hits bottom of navbar (approx 64px)
        end: "bottom 64px",
        onEnter: () => { if (currentViewRef.current === "home") setIsDark(true); },
        onLeave: () => setIsDark(false),
        onEnterBack: () => { if (currentViewRef.current === "home") setIsDark(true); },
        onLeaveBack: () => setIsDark(false),
      }));
    });

    return () => {
      hideShowTrigger.kill();
      darkTriggers.forEach(t => t.kill());
    };
  }, [isLoaded]);

  // Dynamic colors based on isDark. The mobile menu is a black full-screen
  // panel that starts below the bar, so while it is open the bar has to read as
  // dark too or it sits as a cream band across the top of the overlay.
  const onDark = isDark || mobileMenuOpen;
  const bgColor = onDark ? "#000000" : "#F5F5F0";
  const textColor = onDark ? "text-white" : "text-black";
  const borderColor = mobileMenuOpen ? "bg-transparent" : (isDark ? "bg-white" : "bg-black");

  return (
    <>
      <nav
        ref={navRef}
        className={`fixed top-0 left-0 right-0 z-[100] transition-colors duration-300 ease-in-out ${textColor}`}
        style={{ backgroundColor: bgColor }}
      >
        {/* Horizontal bottom border — full width on phones */}
        <div className={`md:hidden absolute bottom-0 left-0 right-0 h-[1.5px] transition-colors duration-300 ${borderColor}`} />

        {/* Horizontal bottom border — Left segment */}
        <div
          className={`hidden md:block absolute bottom-0 left-0 h-[1.5px] transition-colors duration-300 ${borderColor}`}
          style={{
            width: "calc(max(1.5rem, min(5vw, 4rem)) - 24px)",
          }}
        />

        {/* Horizontal bottom border — Right segment */}
        <div
          className={`hidden md:block absolute bottom-0 right-0 h-[1.5px] transition-colors duration-300 ${borderColor}`}
          style={{
            // Clear of the mark's "e.", which ends 59px right of the grid line.
            left: "calc(max(1.5rem, min(5vw, 4rem)) + 64px)",
          }}
        />

        {/* Top vertical border segment above the logo */}
        <div
          className={`hidden md:block absolute top-0 w-[1.5px] transition-colors duration-300 ${borderColor}`}
          style={{
            left: "max(1.5rem, min(5vw, 4rem))",
            height: "40px",
          }}
        />

        {/* Jupiter mark — its orb centred exactly on the line intersection, the
            "e." running on along the bottom border. The orb is 48px across and
            its centre sits 25px into the image, hence the offset. */}
        <div
          className="hidden md:block absolute pointer-events-none z-30"
          style={{
            bottom: 0,
            left: "calc(max(1.5rem, min(5vw, 4rem)) - 25px)",
            transform: "translateY(50%)",
          }}
        >
          <BrandMark onDark={onDark} height={48} />
        </div>

        <div className="flex items-stretch h-14 md:h-16 relative">
          {/* Left spacer with NO vertical border (border removed so it doesn't cross the logo) */}
          <div
            className="hidden md:block shrink-0"
            style={{ width: "max(1.5rem, min(5vw, 4rem))" }}
          />

          {/* Inner nav */}
          {/* min-w-0: without it the brand's full width held this open and pushed
              the burger off 280-320px screens instead of truncating the name. */}
          <div className="flex-1 min-w-0 relative flex items-center px-6">
            {/* Mobile brand. The mark and the wordmark beside it are
                both hidden md:block, so the phone navbar carried no branding at
                all — an empty bar with a burger in it. Tapping returns home,
                which is what people expect of a masthead. */}
            <button
              onClick={() => handleItemClick("home")}
              aria-label="Jupiter Engineering Solutions, go to home"
              className="md:hidden flex items-center gap-2 min-w-0 mr-2"
            >
              <BrandMark onDark={onDark} height={28} />
              <span className="font-friz font-medium tracking-[0.06em] text-[13px] leading-tight text-left truncate">
                Jupiter Engineering Solutions
              </span>
            </button>

            {/* Jupiter wordmark — left side, offset right to clear the mark */}
            <span
              className="hidden md:block font-friz font-medium tracking-[0.12em] select-none relative z-20"
              style={{
                marginLeft: "44px",
                fontSize: "clamp(16px, 1.6vw, 22px)"
              }}
            >
              Jupiter Engineering Solutions
            </span>

            {/* Desktop links, centred in the space between the wordmark and the
                language switcher rather than on the page. Absolutely centred,
                they ignored the wordmark's width and ran over it (measured up
                to 1440px in Telugu). From xl only; narrower screens get the
                burger. */}
            <ul
              className="hidden xl:flex mx-auto px-4 items-center font-medium whitespace-nowrap z-50"
              style={{
                gap: "clamp(12px, 1.5vw, 24px)",
                fontSize: "clamp(13px, 1vw, 15px)"
              }}
            >
              {navItems.map((item) => (
                <li key={item.view}>
                  <button
                    onClick={() => { handleItemClick(item.view); }}
                    // border-current, not a fixed black: over the dark sections the
                    // bar turns black and a black active link vanished into it.
                    className={`hover:opacity-60 transition-opacity py-1 cursor-pointer ${
                      currentView === item.view ? "font-semibold border-b border-current pb-0.5" : ""
                    }`}
                    aria-current={currentView === item.view ? "page" : undefined}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
              {/* Others dropdown. Opens on click, not hover: the hover version
                  closed as the pointer crossed the gap down to the menu, and
                  touch and keyboard users could not open it at all. */}
              <li ref={othersRef} className="relative">
                <button
                  onClick={() => setOthersOpen(!othersOpen)}
                  aria-expanded={othersOpen}
                  className={`flex items-center gap-1 hover:opacity-60 transition-opacity py-1 cursor-pointer ${
                    onOtherPage ? "font-semibold border-b border-current pb-0.5" : ""
                  }`}
                >
                  {t("others")}
                  <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${othersOpen ? "rotate-180" : ""}`} />
                </button>
                {othersOpen && (
                  <div className={`absolute left-1/2 -translate-x-1/2 top-full mt-2 min-w-44 flex flex-col rounded-xl shadow-xl p-1.5 z-50 border ${isDark ? 'bg-zinc-950 border-white/10 text-white' : 'bg-white border-black/10 text-black'}`}>
                    {otherItems.map((sub) => (
                      <button
                        key={sub.view}
                        onClick={() => { setOthersOpen(false); handleItemClick(sub.view); }}
                        aria-current={currentView === sub.view ? "page" : undefined}
                        className={`w-full text-left px-3 py-2.5 text-[14px] rounded-lg transition-colors hover:bg-current/10 ${
                          currentView === sub.view ? "font-semibold bg-current/5" : "font-normal"
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            </ul>

            {/* Desktop CTA & Language Selection */}
            <div className="hidden md:flex items-center gap-4 ml-auto xl:ml-0">
              {/* Language Switcher */}
              <div ref={langRef} className="relative">
                <button
                  onClick={() => setLangOpen(!langOpen)}
                  aria-label="Change language"
                  aria-expanded={langOpen}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-current/25 hover:bg-current/10 transition-colors text-[13px] font-medium"
                >
                  <GlobeIcon className="w-4 h-4" />
                  <span>{language === "en" ? "EN" : language === "gu" ? "GU" : "TE"}</span>
                  <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${langOpen ? "rotate-180" : ""}`} />
                </button>
                {langOpen && (
                  <div className={`absolute right-0 top-full mt-2 w-32 rounded-xl shadow-xl p-1.5 z-50 border ${isDark ? 'bg-zinc-950 border-white/10 text-white' : 'bg-white border-black/10 text-black'}`}>
                    {(["en", "gu", "te"] as Language[]).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => {
                          setLanguage(lang);
                          setLangOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 text-[13px] rounded-lg transition-colors hover:bg-current/10 ${
                          language === lang ? "font-semibold bg-current/5" : "font-normal"
                        }`}
                      >
                        {lang === "en" ? "English" : lang === "gu" ? "ગુજરાતી" : "తెలుగు"}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => { onViewChange("order"); window.scrollTo(0, 0); }}
                className="group inline-flex items-center gap-2 bg-black text-white rounded-full font-medium text-[13px] pl-1.5 pr-4 py-1 hover:bg-neutral-800 transition-colors duration-300"
              >
                <span className="flex shrink-0 items-center justify-center w-6 h-6 rounded-full bg-accent transition-all duration-500 ease-out group-hover:scale-110">
                  <PlusIcon size={10} className="text-white transition-transform duration-500 ease-out group-hover:rotate-180" />
                </span>
                {t("talk_to_us")}
              </button>
            </div>
          </div>

          {/* Burger, phones and tablets */}
          <button
            className="xl:hidden flex flex-col items-center justify-center gap-1.5 px-6"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {/* One transform rather than Tailwind's separate translate/rotate
                utilities: those compile to the standalone `translate` and
                `rotate` properties, which transition-transform does not drive,
                and the open state came out as a shallow chevron instead of an X.
                gap-1.5 puts the bars 3.5px either side of centre. */}
            <span
              className="block w-5 h-px bg-current transition-transform duration-300"
              style={{ transform: mobileMenuOpen ? "translateY(3.5px) rotate(45deg)" : "none" }}
            />
            <span
              className="block w-5 h-px bg-current transition-transform duration-300"
              style={{ transform: mobileMenuOpen ? "translateY(-3.5px) rotate(-45deg)" : "none" }}
            />
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div data-lenis-prevent className="fixed inset-0 z-[99] bg-black text-white flex flex-col pt-20 px-6 pb-10 overflow-y-auto">
          {/* Mobile Language Switcher */}
          <div className="flex items-center justify-around max-md:justify-between border-b border-white/10 pb-4 mb-2">
            {(["en", "gu", "te"] as Language[]).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`px-4 py-2 min-h-[44px] inline-flex items-center justify-center rounded-full border text-[14px] font-medium transition-all ${
                  language === lang 
                    ? "bg-white border-white text-black" 
                    : "border-white/20 text-white/60 hover:text-white"
                }`}
              >
                {lang === "en" ? "English" : lang === "gu" ? "ગુજરાતી" : "తెలుగు"}
              </button>
            ))}
          </div>

          <ul className="flex flex-col text-2xl font-medium">
            {navItems.map(item => (
              <li key={item.view}>
                <button
                  onClick={() => { setMobileMenuOpen(false); handleItemClick(item.view); }}
                  className="w-full text-left py-5 border-b border-white/10 hover:opacity-60 transition-opacity"
                >
                  {item.label}
                </button>
              </li>
            ))}
            <li>
              <button
                onClick={() => setMobileOthersOpen(!mobileOthersOpen)}
                aria-expanded={mobileOthersOpen}
                className="w-full text-left py-5 border-b border-white/10 flex items-center justify-between hover:opacity-60 transition-opacity"
              >
                <span>{t("others")}</span>
                <ChevronDownIcon className={`w-6 h-6 transition-transform duration-200 ${mobileOthersOpen ? "rotate-180" : ""}`} />
              </button>
              {mobileOthersOpen && (
                <div className="pl-6 bg-white/5 py-2 flex flex-col gap-4 border-b border-white/10">
                  {otherItems.map((sub) => (
                    <button
                      key={sub.view}
                      onClick={() => { setMobileMenuOpen(false); handleItemClick(sub.view); }}
                      aria-current={currentView === sub.view ? "page" : undefined}
                      className="w-full text-left py-2 text-lg text-white/75 hover:text-white"
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </li>
          </ul>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onViewChange("order");
              window.scrollTo(0, 0);
            }}
            className="mt-8 inline-flex items-center justify-center gap-3 bg-white text-black hover:bg-neutral-200 rounded-full py-4 font-medium text-base w-full shrink-0"
          >
            {t("talk_to_us")}
          </button>
        </div>
      )}
    </>
  );
}
