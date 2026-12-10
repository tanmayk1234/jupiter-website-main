import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Lottie from "../ui/Lottie";

// The intro is a 16:9 comp (1920x1080) and lottie-web clips it to that frame.
// On any other screen shape the black stopped short and the site showed around
// it (phones in desktop mode, portrait tablets, foldables, 32:9 monitors), and
// on phones, kept black for that reason, the vertical lines ended mid-screen.
// So before it plays the black solid is blown up to cover any screen, and each
// line is made at least as long as the screen along its axis, which is exactly
// its length on the 16:9 desktop it was made for: it reaches the edges and
// collapses at the same pace on every screen. The clip comes off once it is
// drawn (onReady).
// ponytail: sized once at load; turning the device mid-intro can leave lines short.
type Comp = { w: number; h: number; layers: any[] };
function fillScreen(comp: Comp, scale: number) {
  for (const l of comp.layers) {
    if (l.ty === 1) l.ks.s.k = [2000, 2000]; // the black solid, 20x about its centre
    if (!l.nm.startsWith("midlijn")) continue; // the four lines and their black twins
    const path = l.shapes[0].it[0].ks.k, [a, b] = path.v;
    const vertical = a[0] === b[0];
    const half = Math.max(Math.abs(vertical ? a[1] : a[0]), (0.5 * (vertical ? innerHeight : innerWidth)) / scale);
    path.v = vertical ? [[0, -half], [0, half]] : [[half, 0], [-half, 0]];
  }
}

const IntroLoader = React.memo(function IntroLoader({ onHeroStart, onComplete }: { onHeroStart: () => void, onComplete: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [comp, setComp] = useState<Comp | null>(null);
  const [lottieReady, setLottieReady] = useState(false);
  const [warm, setWarm] = useState(false);
  
  // Keep stable references
  const onHeroStartRef = useRef(onHeroStart);
  useEffect(() => {
    onHeroStartRef.current = onHeroStart;
  }, [onHeroStart]);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Lock scroll immediately on mount
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const finishedRef = useRef(false);
  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    document.body.style.overflow = '';
    gsap.to(containerRef.current, {
      opacity: 0,
      duration: 0.5,
      onComplete: () => onCompleteRef.current(),
    });
  }, []);

  // Without this the overlay is a trap. It sits at z-[9999] over the whole site
  // and comes down on the lottie's Complete event or a load or render error. If
  // neither arrives (a download that stalls on mobile data, say) the visitor is
  // left on a covered page with no way through. The animation runs 3.9s, so on
  // any load that works this never fires.
  useEffect(() => {
    const bail = setTimeout(finish, 12000);
    return () => clearTimeout(bail);
  }, [finish]);

  useEffect(() => {
    fetch("/assets/lottie/intro-comp.json")
      .then((r) => r.json())
      .then((c: Comp) => {
        const box = stageRef.current!.getBoundingClientRect();
        fillScreen(c, Math.min(box.width / c.w, box.height / c.h)); // the comp's scale on screen
        setComp(c);
      })
      .catch(finish);
  }, [finish]);

  return (
    <div 
      ref={containerRef} 
      className={`fixed inset-0 z-[9999] transition-colors duration-500 ${lottieReady ? 'bg-transparent' : 'bg-black md:bg-[#050505]'} pointer-events-none`}
    >
      {/* GPU warm-up, under the intro's black while it holds still: one of the
          pain-point dark card and one product card (Cases), same classes. The
          browser builds a GPU program the first time it paints each kind of
          thing (a gradient in a rounded clip, the drop-shadow blur, an outlined
          path), and building these on first sight of the cards held the scroll
          for 100-450 ms on a first visit. The orb stands in for the product
          photo: any image takes the same programs, and it is already loaded.
          Sizes don't matter to the programs; small keeps the image from ever
          counting as the page's largest paint.
          ponytail: copies of those cards' classes; if they change, change these. */}
      {warm && (
        <div aria-hidden="true" className="absolute left-0 top-0 flex gap-6">
          <div className="bg-gradient-to-b from-[#141416] to-[#0A0A0B] rounded-br-2xl border border-white/10 relative overflow-hidden w-[120px] h-[120px]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.03),transparent_50%)]" />
            <div className="absolute -right-16 -top-16 w-52 h-52 opacity-[0.08]">
              <svg viewBox="0 0 100 100" fill="none" className="w-full h-full text-white">
                <ellipse cx="50" cy="50" rx="45" ry="18" stroke="currentColor" strokeWidth="0.8" transform="rotate(-25 50 50)" />
              </svg>
            </div>
            <div className="w-10 h-10 bg-white/5 border border-white/10 rounded-xl" />
          </div>
          <div className="w-[64px] h-[96px] rounded-xl overflow-hidden flex flex-col">
            <div className="flex-1 overflow-hidden relative bg-gradient-to-b from-white to-[#EEEEE8] p-2">
              <img src="/jupiter-mark-orb.webp" alt="" className="w-full h-full object-contain drop-shadow-lg" />
            </div>
            <div className="h-4 bg-black" />
          </div>
        </div>
      )}
      <div className="absolute inset-0 flex items-center justify-center">
        {/* Sets how big the drawing is: full width by 150vh (175vw wide on phones, where shrink-0 stops it shrinking); fillScreen makes it cover the screen */}
        <div ref={stageRef} className="w-full h-[150vh] max-md:w-[175vw] max-md:shrink-0 flex items-center justify-center">
          {comp && <Lottie
            src={comp}
            autoplay
            // Autoplay starts the moment the animation is ready, so this is
            // also when it starts playing.
            onReady={() => {
              stageRef.current?.querySelector("svg > g[clip-path]")?.removeAttribute("clip-path"); // see fillScreen
              setLottieReady(true);
              setTimeout(() => {
                onHeroStartRef.current();
              }, 2000); // 2s after start
              // The intro holds still from ~1.5s (text typed) to ~2.4s (lines
              // collapse); a cold browser can take ~0.8s over this.
              setTimeout(() => setWarm(true), 1500);
              setTimeout(() => setWarm(false), 2300);
            }}
            onComplete={finish}
            // A lottie that fails to load or decode never plays and never
            // completes, so let the site through rather than holding it behind
            // an animation that is not coming.
            onError={finish}
            className="w-full h-full"
          />}
        </div>
      </div>
    </div>
  );
});

export default IntroLoader;
