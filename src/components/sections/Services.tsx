import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useTranslation } from "../providers/LanguageContext";
import { PlusIcon } from "../ui/icons";
import GridLine from "../ui/GridLine";
import type { View } from "../../App";

// Decorative + marks scattered in the black bg
const plusMarks = [
  { top: "8%",  left: "5%"  }, { top: "20%", left: "78%" },
  { top: "35%", left: "52%" }, { top: "55%", left: "12%" },
  { top: "68%", left: "88%" }, { top: "80%", left: "35%" },
  { top: "12%", left: "92%" }, { top: "45%", left: "96%" },
];

const FRAME_COUNT = 132;

// Both viewports scrub the same 132-frame sequence; they differ only in which
// copy of it they fetch. Desktop pulls /frames (800x1422, 4.4 MB). A phone pulls
// /frames-mobile (440x782, 1.5 MB) — the canvas is about 300 CSS px wide there,
// so the larger set is detail nobody can see, paid for on mobile data.
//
// Nothing is fetched until `trigger` is within 1500px of the viewport. Fetched on
// mount, the 132 requests went out while the intro was still playing and competed
// with the first screen. The section starts at least 2,200px below the first
// screen on desktops and tablets and 2,650px below it on phones (measured from 360
// to 2560 wide, in all three languages), so a page nobody scrolls fetches none of
// it, and a visitor scrolling down has 1500px of scrolling in hand before the
// canvas comes into view.
function loadSequence(canvas: HTMLCanvasElement, dir: string, trigger: Element) {
  const ctx2d = canvas.getContext("2d");
  if (!ctx2d) return null;

  const images: HTMLImageElement[] = [];
  // The frame the scrub last asked for, kept apart from what is on the canvas.
  // The scrub can get ahead of the downloads, and the frame it is waiting on has
  // to draw when it arrives, not on the next scroll tick.
  let wantedFrame = 0;
  let dimensionsSet = false;

  const renderFrame = (index: number) => {
    const img = images[index];
    if (!img || !img.complete) return;
    if (!dimensionsSet) {
      // Set canvas internal resolution once from first loaded image
      canvas.width = img.width;
      canvas.height = img.height;
      dimensionsSet = true;
    }
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    ctx2d.drawImage(img, 0, 0);
  };

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    observer.disconnect();
    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image();
      // The first frame is the one the canvas shows as it comes into view; the
      // rest queue behind it in the order the scrub plays them.
      img.fetchPriority = i === 1 ? "high" : "low";
      img.src = `${dir}/frame_${String(i).padStart(4, "0")}.webp`;
      const frameIndex = i - 1;
      img.onload = () => {
        // Draw the frame if the scrub is waiting on it, or if the canvas is still empty
        if (frameIndex === wantedFrame || !dimensionsSet) renderFrame(frameIndex);
      };
      images.push(img);
    }
  }, { rootMargin: "1500px 0px" });
  observer.observe(trigger);

  return {
    show: (index: number) => {
      wantedFrame = index;
      renderFrame(index);
    },
    stop: () => observer.disconnect(),
  };
}

export default function Services({ onViewChange }: { onViewChange?: (view: View) => void }) {
  const { language, t } = useTranslation();
  const sectionRef  = useRef<HTMLElement>(null);
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const mCanvasRef  = useRef<HTMLCanvasElement>(null);
  const mTrackRef   = useRef<HTMLDivElement>(null);

  const localizedPanels = [
    {
      id: "shell-tube",
      heading: language === "en" ? (
        <>Shell & Tube <em className="font-accent font-normal tracking-normal">Exchangers</em></>
      ) : language === "gu" ? (
        <>શેલ અને ટ્યુબ <em className="font-accent font-normal tracking-normal">હીટ એક્સચેન્જર્સ</em></>
      ) : (
        <>షెల్ & ట్యూబ్ <em className="font-accent font-normal tracking-normal">హీట్ ఎక్స్ఛేంజర్స్</em></>
      ),
      body: t("services_1_body")
    },
    {
      id: "graphite",
      heading: language === "en" ? (
        <>Graphite <em className="font-accent font-normal tracking-normal">Technology</em></>
      ) : language === "gu" ? (
        <>ગ્રેફાઇટ <em className="font-accent font-normal tracking-normal">ટેકનોલોજી</em></>
      ) : (
        <>గ్రాఫైట్ <em className="font-accent font-normal tracking-normal">టెక్నాలజీ</em></>
      ),
      body: t("services_2_body")
    },
    {
      id: "thermal-design",
      heading: language === "en" ? (
        <>Precision <em className="font-accent font-normal tracking-normal">Thermal</em> Design</>
      ) : language === "gu" ? (
        <>ચોક્કસ <em className="font-accent font-normal tracking-normal">થર્મલ</em> ડિઝાઇન</>
      ) : (
        <>ఖచ్చితమైన <em className="font-accent font-normal tracking-normal">థర్మల్</em> డిజైన్</>
      ),
      body: t("services_3_body")
    },
    {
      id: "performance",
      heading: language === "en" ? (
        <>Lifecycle <em className="font-accent font-normal tracking-normal">Performance</em></>
      ) : language === "gu" ? (
        <>લાઇફસાયકલ <em className="font-accent font-normal tracking-normal">પર્ફોર્મન્સ</em></>
      ) : (
        <>లైఫ్‌సైకిల్ <em className="font-accent font-normal tracking-normal">పెర్ఫార్మెన్స్</em></>
      ),
      body: t("services_4_body")
    }
  ];

  // --- Scroll-driven frame animation ---
  useEffect(() => {
    // Each viewport fetches only its own copy of the sequence; the phone runs the
    // effect below instead. Without this gate a phone downloaded the 4.4 MB
    // desktop set for a canvas inside a `hidden md:block` wrapper that never paints.
    // ponytail: checked once on mount, not on resize. Crossing 768px without a
    // reload leaves one canvas unfed; costs nothing to live with.
    if (!window.matchMedia("(min-width: 768px)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas || !sectionRef.current) return;

    const sequence = loadSequence(canvas, "/frames", sectionRef.current);
    if (!sequence) return;

    // GSAP context for ScrollTrigger
    const gsapCtx = gsap.context(() => {
      // Frame scrubber — covers the entire black section
      const obj = { frame: 0 };
      gsap.to(obj, {
        frame: FRAME_COUNT - 1,
        ease: "none",
        snap: "frame",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.5,
        },
        onUpdate: () => {
          sequence.show(Math.round(obj.frame));
        },
      });
      // Entrance fade-in, then hold. No exit fade: this timeline ends as the last
      // panel arrives, so one left that panel's text beside an empty space. The
      // sticky video scrolls away with the section instead.
      const containerTl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          end: "bottom bottom",
          scrub: true,
        }
      });

      containerTl.fromTo(videoContainerRef.current,
        { opacity: 0, scale: 0.95 },
        { opacity: 1, scale: 1, duration: 1, ease: "none" }
      )
      .to(videoContainerRef.current,
        { opacity: 1, scale: 1, duration: 8, ease: "none" }
      );
    }, sectionRef);

    return () => {
      sequence.stop();
      gsapCtx.revert();
    };
  }, []);

  // --- Same sequence on a phone, scrubbed by its own pinned track ---
  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) return;

    const canvas = mCanvasRef.current;
    const track = mTrackRef.current;
    if (!canvas || !track) return;

    const sequence = loadSequence(canvas, "/frames-mobile", track);
    if (!sequence) return;

    const gsapCtx = gsap.context(() => {
      const obj = { frame: 0 };
      gsap.to(obj, {
        frame: FRAME_COUNT - 1,
        ease: "none",
        snap: "frame",
        // Tied to the track rather than the whole section: the section also
        // holds the text panels below, and the sequence should have finished
        // playing by the time they arrive.
        scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 0.5 },
        onUpdate: () => sequence.show(Math.round(obj.frame)),
      });
    }, track);

    return () => {
      sequence.stop();
      gsapCtx.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="relative bg-black text-white section-dark">
      {/* Decorative plus marks */}
      {plusMarks.map((p, i) => (
        <span
          key={i}
          className="absolute text-white/5 text-xl select-none pointer-events-none"
          style={p}
        >+</span>
      ))}

      <GridLine className="absolute bg-white" />

      {/* Mobile: the sequence pins and scrubs, then the panels follow */}
      <div className="md:hidden">
        <div ref={mTrackRef} className="relative h-[200svh]">
          <div className="sticky top-0 h-svh flex items-center justify-center px-8">
            <div className="relative w-full max-w-[300px] aspect-[9/16] flex items-center justify-center">
              <canvas
                ref={mCanvasRef}
                width={440}
                height={782}
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: "1.25rem",
                  display: "block",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: stacked layout */}
      <div className="md:hidden px-6 pt-4 pb-24 flex flex-col gap-16">
        {localizedPanels.map((p) => (
          <div key={p.id} className="flex flex-col gap-5">
            <h3 className="font-display font-medium text-[clamp(1.8rem,5vw,3rem)] leading-[1.05] tracking-[-0.03em]">
              {p.heading}
            </h3>
            <p className="font-display text-[15px] text-white/70 leading-[1.7]">{p.body}</p>
            <button 
              onClick={() => { onViewChange?.("order"); window.scrollTo(0, 0); }}
              className="self-start inline-flex items-center gap-2.5 border border-white/20 text-white rounded-full font-display font-medium text-[14px] pl-1.5 pr-5 py-1.5 min-h-[48px] hover:bg-white hover:text-black transition-colors duration-300"
            >
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white/10">
                <PlusIcon size={12} />
              </span>
              {t("services_discover_btn")}
            </button>
          </div>
        ))}
      </div>

      {/* Desktop: sticky video on right, scroll panels on left */}
      <div className="hidden md:block relative min-h-screen">
        {/* Left — scroll panels */}
        <div className="w-[55%] flex flex-col px-[max(1.5rem,min(5vw,4rem))] pl-[calc(max(1.5rem,min(5vw,4rem))+2rem)]">
          {localizedPanels.map((p) => (
            <div
              key={p.id}
              id={`te-panel-${p.id}`}
              className="min-h-screen flex flex-col justify-center py-24 max-w-[520px]"
            >
              <h3 className="font-display font-medium text-[clamp(2rem,3.5vw,4rem)] leading-[1.05] tracking-[-0.03em] mb-6">
                {p.heading}
              </h3>
              <p className="font-display text-[16px] text-white/70 leading-[1.7] mb-8 max-w-[48ch]">
                {p.body}
              </p>
              <button 
                onClick={() => { onViewChange?.("order"); window.scrollTo(0, 0); }}
                className="self-start inline-flex items-center gap-2.5 border border-white/20 text-white rounded-full font-display font-medium text-[14px] pl-1.5 pr-5 py-1.5 hover:bg-white hover:text-black transition-colors duration-300"
              >
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white/10">
                  <PlusIcon size={12} />
                </span>
                {t("services_discover_btn")}
              </button>
            </div>
          ))}
        </div>

        {/* Right — sticky scroll-driven video frames (absolutely positioned, sticky inside) */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: '45%',
          }}
        >
          <div
            style={{
              position: 'sticky',
              top: 0,
              height: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
            }}
          >
            <div ref={videoContainerRef} className="relative w-full max-w-[420px] aspect-[9/16] flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={800}
                height={1422}
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '1.5rem',
                  display: 'block',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
