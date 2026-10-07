import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import lottie, { type AnimationItem } from "lottie-web/build/player/lottie_light";

export type LottieHandle = { play: () => void; stop: () => void };

type Props = {
  src: string;
  autoplay?: boolean;
  loop?: boolean;
  className?: string;
  onReady?: () => void;
  onComplete?: () => void;
  onError?: () => void;
};

// lottie-web's SVG renderer with the settings @dotlottie/react-player used to
// pass it, so the animations draw exactly as they were tuned. That player
// wrapped this same library (5.13); it was dropped for its deprecated
// dependency chain. The light build is enough: none of the files use expressions.
const Lottie = forwardRef<LottieHandle, Props>(function Lottie(
  { src, autoplay = false, loop = false, className, onReady, onComplete, onError },
  ref
) {
  const boxRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<AnimationItem | null>(null);
  const callbacks = useRef({ onReady, onComplete, onError });
  useEffect(() => {
    callbacks.current = { onReady, onComplete, onError };
  });

  useImperativeHandle(ref, () => ({
    play: () => animRef.current?.play(),
    stop: () => animRef.current?.stop(),
  }), []);

  useEffect(() => {
    const anim = lottie.loadAnimation({
      container: boxRef.current!,
      renderer: "svg",
      path: src,
      autoplay,
      loop,
      rendererSettings: {
        progressiveLoad: true,
        hideOnTransparent: true,
        filterSize: { width: "200%", height: "200%", x: "-50%", y: "-50%" },
      },
    });
    animRef.current = anim;
    anim.addEventListener("DOMLoaded", () => callbacks.current.onReady?.());
    anim.addEventListener("complete", () => callbacks.current.onComplete?.());
    anim.addEventListener("data_failed", () => callbacks.current.onError?.());
    anim.addEventListener("error", () => callbacks.current.onError?.());
    return () => {
      anim.destroy();
      animRef.current = null;
    };
  }, [src, autoplay, loop]);

  return <div ref={boxRef} className={className} />;
});

export default Lottie;
