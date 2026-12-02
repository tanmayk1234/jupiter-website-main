import React, { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// The live instance, for code that scrolls the page itself (the Services
// chapter rail). Null when reduced motion leaves scrolling native.
let instance: Lenis | null = null;
export const getLenis = () => instance;

export default function LenisProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Smoothed scrolling is motion the visitor didn't ask for. And touch
    // screens scroll natively anyway (Lenis leaves touch alone), but its
    // non-passive touch listeners made every swipe wait for the main thread
    // before it could start. ScrollTrigger runs on native scroll without it.
    if (window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;

    // Defaults: the wheel is eased by lerp 0.1. A `duration` here overrides the
    // lerp with a fixed-length ease; at 1.4s the page crept on for over a
    // second after the wheel stopped.
    const lenis = new Lenis();
    instance = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    
    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);
    
    return () => {
      instance = null;
      lenis.destroy();
      gsap.ticker.remove(updateLenis);
    };
  }, []);
  return <>{children}</>;
}
