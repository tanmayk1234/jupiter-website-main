import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import SplitText from "../ui/SplitText";
import Lottie, { type LottieHandle } from "../ui/Lottie";
import { useTranslation } from "../providers/LanguageContext";
import { PlusIcon } from "../ui/icons";
import type { View } from "../../App";

// WGB icon-button component
function WGBButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group inline-flex items-center gap-3 rounded-full font-medium text-[15px] pr-5 pl-1.5 py-1.5 transition-all duration-500 ease-out hover:scale-[1.04] active:scale-[0.97] hover:shadow-xl bg-black text-white hover:bg-neutral-800"
    >
      <span className="flex shrink-0 items-center justify-center w-8 h-8 rounded-full transition-all duration-500 ease-out bg-accent group-hover:scale-110">
        <PlusIcon className="text-white transition-transform duration-500 ease-out group-hover:rotate-180" />
      </span>
      {label}
    </button>
  );
}

export default function Hero({ isLoaded, onViewChange }: { isLoaded: boolean; onViewChange?: (view: View) => void }) {
  const { language, t } = useTranslation();
  const [hasAnimated, setHasAnimated] = useState(false);
  const subtextRef    = useRef<HTMLParagraphElement>(null);
  const btnsRef       = useRef<HTMLDivElement>(null);
  const introLottieRef = useRef<HTMLDivElement>(null);
  const loopLottieRef  = useRef<HTMLDivElement>(null);
  const mobileLottieRef = useRef<HTMLDivElement>(null);
  const mobileFormRef   = useRef<HTMLDivElement>(null);

  const preloaderPlayerRef = useRef<LottieHandle>(null);
  const loopPlayerRef      = useRef<LottieHandle>(null);
  const mobilePlayerRef    = useRef<LottieHandle>(null);
  const mobileFormPlayerRef = useRef<LottieHandle>(null);

  const vLineRef      = useRef<HTMLDivElement>(null);

  // Each viewport mounts only its own pair of orbit lotties. Both pairs used to
  // mount everywhere, so every device fetched, built and played two animations
  // inside a display:none wrapper.
  // If the window crosses the breakpoint later (a rotated tablet, DevTools'
  // device toolbar), the other pair mounts and goes straight to its loop.
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia("(min-width: 768px), (orientation: landscape)").matches);
  const [switched, setSwitched] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px), (orientation: landscape)");
    const onChange = () => { setIsDesktop(mq.matches); setSwitched(true); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    // isLoaded fires two seconds into the intro. A second later its black lifts
    // and its lines close to the centre: the orbit starts drawing itself in as
    // they do, on phones as on desktop. Phones used to wait 2.6s, because the
    // intro stayed black on them until it ended; it lifts at the same moment on
    // every screen now (see IntroLoader), and the wait left the page empty for a
    // second after the lines had closed. The phone artwork opens on an empty
    // frame and draws itself in, so it needs no fade of its own.
    setTimeout(() => {
      preloaderPlayerRef.current?.play();
      // loop player is intentionally NOT started here —
      // it starts from frame 0 only when the preloader completes (see onComplete below)
      gsap.set(mobileFormRef.current, { opacity: 1 });
      mobileFormPlayerRef.current?.play();
    }, 1200);

    gsap.fromTo(subtextRef.current, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, delay: 3.0, ease: "power3.out" });
    if (btnsRef.current) {
      gsap.fromTo(btnsRef.current.children,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, delay: 3.4, ease: "power3.out" }
      );
    }
    // Fade in the grid lines after the circle finishes drawing
    if (vLineRef.current) {
      gsap.fromTo(vLineRef.current, 
        { opacity: 0 }, 
        { opacity: 1, duration: 1.5, delay: 3.2, ease: "power2.out" }
      );
    }

    // Set hasAnimated to true after the entrance animations complete so subsequent language switches render text immediately
    const timer = setTimeout(() => {
      setHasAnimated(true);
    }, 3800);

    return () => clearTimeout(timer);
  }, [isLoaded]);

  return (
    <section
      className="relative min-h-[min(100svh,75vw)] max-md:portrait:min-h-0 pt-20 px-6 md:px-[max(1.5rem,min(5vw,4rem))] landscape:px-[max(1.5rem,min(5vw,4rem))] flex flex-col justify-center max-md:portrait:pb-8 overflow-hidden"
      style={{ backgroundColor: "#F5F5F0" }}
    >
      {/* Left vertical border — starts exactly below the logo and runs full height */}
      <div ref={vLineRef} className="hidden md:block landscape:block absolute bottom-0 w-[1.5px] bg-black z-20 pointer-events-none opacity-0" style={{ left: "max(1.5rem, min(5vw, 4rem))", top: "88px" }} />

      {/* Background Lottie — desktop only. On a phone the orbit is a block of
          its own above the headline (below), not a layer behind the text. */}
      <div className="max-md:portrait:hidden absolute inset-0 pointer-events-none z-0 scale-[1.1] md:scale-[1.15] md:translate-x-[5%] translate-y-[-5%] md:translate-y-[-2%]">
        <div ref={introLottieRef} className="absolute inset-0" style={switched ? { opacity: 0 } : undefined}>
          {isDesktop && <Lottie
            ref={preloaderPlayerRef}
            src="/assets/lottie/preloader-orbit.json"
            onComplete={() => {
              // Reset loop to frame 0 and start it just as crossfade begins
              loopPlayerRef.current?.stop();
              loopPlayerRef.current?.play();
              gsap.to(loopLottieRef.current, {
                opacity: 1,
                duration: 1.8,
                ease: "power2.inOut",
              });
              gsap.to(introLottieRef.current, {
                opacity: 0,
                duration: 1.6,
                delay: 0.4,
                ease: "power2.inOut",
              });
            }}
            className="absolute inset-0"
          />}
        </div>
        <div ref={loopLottieRef} className="absolute inset-0 opacity-0" style={switched ? { opacity: 1 } : undefined}>
          {isDesktop && <Lottie
            ref={loopPlayerRef}
            src="/assets/lottie/loop-circles.json"
            loop
            autoplay={switched}
            className="absolute inset-0"
          />}
        </div>
      </div>

      {/* Mobile orbit — a block in the flow, above the headline, the way the
          reference lays it out on a phone. Desktop keeps it as a background
          layer; here it has its own space so the artwork is never behind the
          text. It runs the same two stages desktop does: the orbit draws
          itself in, then hands over to the loop.

          The artwork sits right-of-centre inside its 16:9 composition, so the
          inner div re-centres it before scaling: CSS applies translate before
          scale, which is why the percentages are small and the scale is large.
          Both were measured off a render, not guessed.

          mobile-orbit-form.json is not a copy of the desktop file. On
          desktop the rings start centred and slide right into place, which on
          a phone ran ~190px off the left edge while the first ring drew. Here
          the ring group holds its resting position from the first frame and
          ring 1 opens at 0.8x scale, 25px right; from frame ~293 on it is
          identical to desktop. Measured to stay 13px+ inside 360-430px
          screens. */}
      <div data-orbit-mobile className="md:hidden landscape:hidden relative z-0 w-full max-w-[382px] h-[290px] pointer-events-none mb-11">
        <div className="absolute inset-0 scale-[2.0] translate-x-[-41.5%] translate-y-[-4.7%]">
          <div ref={mobileFormRef} className="absolute inset-0 opacity-0">
            {!isDesktop && <Lottie
              ref={mobileFormPlayerRef}
              src="/assets/lottie/mobile-orbit-form.json"
              onComplete={() => {
                mobilePlayerRef.current?.stop();
                mobilePlayerRef.current?.play();
                gsap.to(mobileLottieRef.current, { opacity: 1, duration: 1.8, ease: "power2.inOut" });
                gsap.to(mobileFormRef.current, { opacity: 0, duration: 1.6, delay: 0.4, ease: "power2.inOut" });
              }}
              className="absolute inset-0"
            />}
          </div>
          <div ref={mobileLottieRef} className="absolute inset-0 opacity-0" style={switched ? { opacity: 1 } : undefined}>
            {!isDesktop && <Lottie
              ref={mobilePlayerRef}
              src="/assets/lottie/mobile-orbit-loop.json"
              loop
              autoplay={switched}
              className="absolute inset-0"
            />}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-[1100px] md:pl-10 landscape:pl-10">
        {/* Headline */}
        <SplitText
          key={language}
          as="h1"
          startTrigger={isLoaded}
          delay={hasAnimated ? 0.05 : 2.6}
          className="hero-headline font-medium text-[clamp(2.25rem,5.8vw,8rem)] tracking-[-0.04em] m-0 text-black mb-8"
          text={
            <>
              {t("hero_headline_1")}<br />{t("hero_headline_2")}<br /><em className="font-accent font-normal tracking-normal">{t("hero_headline_3")}</em>
            </>
          }
        />

        {/* Subtext + buttons */}
        <div className="flex flex-col gap-6">
          <p ref={subtextRef} className="opacity-0 text-black/60 text-[clamp(15px,1.2vw,18px)] max-w-[min(55ch,calc(50vw-6rem))] max-md:portrait:max-w-none">
            {t("hero_subtext")}
          </p>
          <div ref={btnsRef} className="flex">
            <span className="opacity-0">
              <WGBButton label={t("hero_cta")} onClick={() => { onViewChange?.("order"); window.scrollTo(0, 0); }} />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
