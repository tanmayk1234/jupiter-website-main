import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import SplitText from "../ui/SplitText";
import { DotLottiePlayer, PlayerEvents } from "@dotlottie/react-player";
import type { DotLottieCommonPlayer } from "@dotlottie/react-player";
import { useTranslation } from "../providers/LanguageContext";
import { PlusIcon } from "../ui/icons";

// WGB icon-button component
function WGBButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group inline-flex items-center gap-3 rounded-full font-display font-medium text-[15px] pr-5 pl-1.5 py-1.5 transition-all duration-500 ease-out hover:scale-[1.04] active:scale-[0.97] hover:shadow-xl bg-black text-white hover:bg-neutral-800"
    >
      <span className="flex items-center justify-center w-8 h-8 rounded-full transition-all duration-500 ease-out bg-white group-hover:scale-110">
        <PlusIcon className="text-black transition-transform duration-500 ease-out group-hover:rotate-180" />
      </span>
      {label}
    </button>
  );
}

/**
 * The two framings the phone's orbit moves between, as GSAP transforms on the
 * wrapper. Percentages are of the wrapper's own box, and GSAP composes them as
 * translate-then-scale, so a translate is not multiplied by the scale.
 *
 * Numbers come from rasterising every third frame of the animation in an
 * unclipped box and reading its inked bounds — getBBox is no use here, since
 * the artwork is stroked with trim paths and reports geometry that is not
 * drawn. In fractions of the composition:
 *
 *   rotating in (frames 237-284)  x 0.147-0.842
 *   settling    (frames 285-300)  x 0.498-0.913
 *   at rest     (frame 459)       x 0.515-0.915
 *
 * `wide` has to hold the union of everything up to frame 300, x 0.147-0.913:
 * centred on 0.530, the widest scale that keeps it inside a 342px block is
 * 1.26. `rest` is the framing the orbit keeps once formed, and the one the
 * looping file was checked against (it fits up to a scale of 2.29, so the
 * loop never needs the wide view).
 */
const MOBILE_ORBIT_CAM = {
  wide: { scale: 1.26, xPercent: -3.8, yPercent: -1.9 },
  rest: { scale: 2.0, xPercent: -41.5, yPercent: -4.7 },
};

export default function Hero({ isLoaded, onViewChange }: { isLoaded: boolean; onViewChange?: (view: "home" | "order" | "about" | "blog" | "resources" | "sustainability") => void }) {
  const { language, t } = useTranslation();
  const [hasAnimated, setHasAnimated] = useState(false);
  const containerRef  = useRef<HTMLElement>(null);
  const subtextRef    = useRef<HTMLParagraphElement>(null);
  const btnsRef       = useRef<HTMLDivElement>(null);
  const introLottieRef = useRef<HTMLDivElement>(null);
  const loopLottieRef  = useRef<HTMLDivElement>(null);
  const mobileLottieRef = useRef<HTMLDivElement>(null);
  const mobileFormRef   = useRef<HTMLDivElement>(null);
  const mobileCamRef    = useRef<HTMLDivElement>(null);

  const preloaderPlayerRef = useRef<DotLottieCommonPlayer>(null);
  const loopPlayerRef      = useRef<DotLottieCommonPlayer>(null);
  const mobilePlayerRef    = useRef<DotLottieCommonPlayer>(null);
  const mobileFormPlayerRef = useRef<DotLottieCommonPlayer>(null);

  const vLineRef      = useRef<HTMLDivElement>(null);
  const hLineRef      = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoaded) return;

    setTimeout(() => {
      preloaderPlayerRef.current?.play();
      // loop player is intentionally NOT started here —
      // it starts from frame 0 only when the preloader completes (see onEvent below)
    }, 1200);

    // isLoaded fires two seconds into the intro, but the intro overlay covers
    // the page until its own animation completes and fades — about 2.4s after
    // this. Starting the phone's forming pass on the same 1.2s as desktop meant
    // its opening sweep, the part that actually reads as motion, played behind a
    // black screen, and the orbit was already assembled by the time the page
    // appeared. It starts once the page is visible instead, at full strength:
    // the artwork opens on an empty frame and draws itself in, so it needs no
    // fade of its own.
    // The orbit is drawn for a 16:9 frame, so its opening move — the ellipse
    // rotating in edge-on — is 1.7x wider than the orbit ever ends up, and it
    // swings out to the left. Framed for the phone at its resting size it runs
    // off both sides of the screen for about eight tenths of a second.
    //
    // So the framing moves with it. The wrapper holds a wider, roughly centred
    // view while that rotation plays, then settles into the resting framing as
    // the rotation ends and the rings start multiplying. One push-in, no
    // reversal: it reads as the camera settling rather than a correction.
    // Both views were measured off rasterised frames — see MOBILE_ORBIT_CAM.
    setTimeout(() => {
      gsap.set(mobileCamRef.current, MOBILE_ORBIT_CAM.wide);
      gsap.set(mobileFormRef.current, { opacity: 1 });
      mobileFormPlayerRef.current?.play();
      gsap.to(mobileCamRef.current, {
        ...MOBILE_ORBIT_CAM.rest,
        duration: 1.1,
        delay: 2.1,   // frame 300: the rotation is over and the rings take over
        ease: "power2.inOut",
      });
    }, 2600);

    gsap.fromTo(subtextRef.current, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, delay: 3.0, ease: "power3.out" });
    if (btnsRef.current) {
      gsap.fromTo(btnsRef.current.children,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, delay: 3.4, stagger: 0.1, ease: "power3.out" }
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
      ref={containerRef}
      className="relative min-h-svh max-md:min-h-0 pt-20 px-6 md:px-[max(1.5rem,min(5vw,4rem))] flex flex-col justify-center max-md:pb-8 overflow-hidden"
      style={{ backgroundColor: "#F5F5F0" }}
    >
      {/* Left vertical border — starts exactly below the logo and runs full height */}
      <div ref={vLineRef} className="hidden md:block absolute bottom-0 w-[1.5px] bg-black z-20 pointer-events-none opacity-0" style={{ left: "max(1.5rem, min(5vw, 4rem))", top: "88px" }} />

      {/* Background Lottie — desktop only. On a phone the orbit is a block of
          its own above the headline (below), not a layer behind the text. */}
      <div className="max-md:hidden absolute inset-0 w-full h-full pointer-events-none z-0 scale-[1.1] md:scale-[1.15] translate-x-0 md:translate-x-[5%] translate-y-[-5%] md:translate-y-[-2%]">
        <div className="hidden md:block w-full h-full">
          <div ref={introLottieRef} className="absolute inset-0 w-full h-full">
            <DotLottiePlayer
              ref={preloaderPlayerRef}
              src="/assets/lottie/preloader-orbit.lottie"
              autoplay={false}
              loop={false}
              rendererSettings={{ glyphs: false }}
              onEvent={(event) => {
                if (event === PlayerEvents.Complete) {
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
                }
              }}
              className="absolute inset-0 w-full h-full"
              style={{ objectFit: "contain" }}
            />
          </div>
          <div ref={loopLottieRef} className="absolute inset-0 w-full h-full opacity-0">
            <DotLottiePlayer
              ref={loopPlayerRef}
              src="/assets/lottie/loop-circles.lottie"
              autoplay={false}
              loop
              rendererSettings={{ glyphs: false }}
              className="absolute inset-0 w-full h-full"
              style={{ objectFit: "contain" }}
            />
          </div>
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
          Both were measured off a render, not guessed. */}
      <div data-orbit-mobile className="md:hidden relative z-0 w-full h-[290px] shrink-0 pointer-events-none mb-11">
        <div ref={mobileCamRef} className="absolute inset-0">
          <div ref={mobileFormRef} className="absolute inset-0 w-full h-full opacity-0">
            <DotLottiePlayer
              ref={mobileFormPlayerRef}
              src="/assets/lottie/mobile-orbit-form.lottie"
              autoplay={false}
              loop={false}
              rendererSettings={{ glyphs: false }}
              onEvent={(event) => {
                if (event === PlayerEvents.Complete) {
                  mobilePlayerRef.current?.stop();
                  mobilePlayerRef.current?.play();
                  gsap.to(mobileLottieRef.current, { opacity: 1, duration: 1.8, ease: "power2.inOut" });
                  gsap.to(mobileFormRef.current, { opacity: 0, duration: 1.6, delay: 0.4, ease: "power2.inOut" });
                }
              }}
              className="absolute inset-0 w-full h-full"
              style={{ objectFit: "contain" }}
            />
          </div>
          <div ref={mobileLottieRef} className="absolute inset-0 w-full h-full opacity-0">
            <DotLottiePlayer
              ref={mobilePlayerRef}
              src="/assets/lottie/mobile-orbit-loop.lottie"
              autoplay={false}
              loop
              rendererSettings={{ glyphs: false }}
              className="absolute inset-0 w-full h-full"
              style={{ objectFit: "contain" }}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-[1100px] md:pl-10">
        {/* Headline */}
        <div>
          <SplitText
            key={language}
            startTrigger={isLoaded}
            delay={hasAnimated ? 0.05 : 2.6}
            className="hero-headline font-display font-medium text-[clamp(2.25rem,5.8vw,8rem)] leading-[0.92] tracking-[-0.04em] m-0 text-black mb-8"
            text={
              <>
                {t("hero_headline_1")}<br />{t("hero_headline_2")}<br /><em className="font-accent font-normal tracking-normal">{t("hero_headline_3")}</em>
              </>
            }
          />
        </div>

        {/* Subtext + buttons */}
        <div className="flex flex-col gap-6">
          <p ref={subtextRef} className="opacity-0 font-display text-black/60 text-[clamp(15px,1.2vw,18px)] max-w-[55ch]">
            {t("hero_subtext")}
          </p>
          <div ref={btnsRef} className="flex flex-wrap items-center gap-3">
            <span className="opacity-0">
              <WGBButton label={t("hero_cta")} onClick={() => { onViewChange?.("order"); window.scrollTo(0, 0); }} />
            </span>
          </div>
        </div>
      </div>

      {/* Bottom border removed per user request */}
    </section>
  );
}
