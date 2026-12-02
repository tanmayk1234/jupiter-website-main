import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import SplitType from "split-type";

export default function SplitText({
  text,
  className,
  delay,
  startTrigger,
  as: Tag = "div",
}: {
  text: React.ReactNode;
  className?: string;
  delay: number;
  startTrigger: boolean;
  as?: "div" | "h1";
  key?: React.Key;
}) {
  const textRef = useRef<HTMLHeadingElement & HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!startTrigger) return;

    // Split text into words before it is painted.
    // Spans, not SplitType's default divs: a div is not allowed inside an h1.
    const split = new SplitType(textRef.current, { types: "words", tagName: "span" });

    gsap.fromTo(split.words,
      { opacity: 0 },
      {
        opacity: 1,
        stagger: 0.05,
        duration: 0.8,
        ease: "power3.out",
        delay: delay
      }
    );

    return () => {
      split.revert();
    };
    // Not delay: Hero changes it 3.8s after startTrigger, and re-running this
    // would split the headline again and replay its fade.
  }, [startTrigger]);

  return (
    <Tag
      ref={textRef}
      className={className}
      style={{ opacity: startTrigger ? 1 : 0 }}
    >
      {text}
    </Tag>
  );
}
