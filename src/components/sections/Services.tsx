import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation, type Language } from "../providers/LanguageContext";
import { getLenis } from "../providers/LenisProvider";
import { PlusIcon } from "../ui/icons";
import GridLine from "../ui/GridLine";
import type { View } from "../../App";

// The scroll-driven 3D heat exchanger (three.js, ../three/graphiteHx.js) that
// replaced the 132-frame image scrub. The section is 500vh tall with a sticky
// stage; the timeline in graphiteHx.js maps scroll to the camera, the exploded
// view, the cutaway and the flow, and fades these chapters in and out. The page
// behind it goes from the site's cream to black and back, so it meets the cream
// Cases and Testimonials sections on either side without a seam.

type Labels = Record<
  "shell" | "shellSub" | "channel" | "tubeSheet" | "tubes" | "baffles" | "baffleSub" | "tube" | "tubeSub"
  | "tubeSheetSub" | "shellIn" | "shellOut" | "tubeIn" | "tubeOut",
  string
>;

type Copy = {
  aria: string;
  eyebrow: string;
  title: ReactNode;
  lede: string;
  cue: string;
  chapters: { eyebrow: string; rail: string; heading: ReactNode; body: string }[];
  chips: string[];
  legend: [string, string];
  specs: [string, string, string, string];
  cta: string;
  rail: string;
  labels: Labels;
};

const em = (s: string) => <em className="font-accent font-normal tracking-normal">{s}</em>;

const COPY: Record<Language, Copy> = {
  en: {
    aria: "Graphite shell and tube heat exchanger",
    eyebrow: "Heat exchange solutions",
    title: <>Graphite Shell &amp; Tube {em("Heat Exchanger")}</>,
    lede: "Corrosion resistant. High thermal efficiency. Reliable performance. Designed, fabricated and tested under one roof in Nashik.",
    cue: "Scroll to take it apart",
    chapters: [
      { eyebrow: "01  Shell & Tube", rail: "Shell & Tube", heading: <>Shell &amp; Tube {em("Exchangers")}</>,
        body: "A steel, FRP or PP shell around a bundle of graphite tubes, clamped between graphite tube sheets and guided by baffles. No outsourcing of core work." },
      { eyebrow: "02  Graphite", rail: "Graphite", heading: <>Graphite {em("Technology")}</>,
        body: "Impervious graphite tubes and tube sheets for superior chemical compatibility, where acids eat through steel. Built for acid cooling, chlor-alkali, pharma and fine chemicals." },
      { eyebrow: "03  Thermal design", rail: "Thermal", heading: <>Precision {em("Thermal")} Design</>,
        body: "True counter-flow. The hot shell side weaves across segmental baffles from right to left while the cold tube side runs straight through the graphite tubes from left to right, which keeps a larger temperature difference along the whole length." },
      { eyebrow: "04  Lifecycle", rail: "Lifecycle", heading: <>Lifecycle {em("Performance")}</>,
        body: "Low maintenance, long service life. Every unit verified per ASME / IS 2825 before it leaves the shop." },
    ],
    chips: ["Tube Ø 12–38 mm", "Impervious graphite", "High thermal conductivity"],
    legend: ["Shell side flow, hot", "Tube side flow, cold"],
    specs: ["Design pressure, up to", "Design temperature", "Heat transfer area", "Tube diameter"],
    cta: "Request a quote",
    rail: "Chapters",
    labels: {
      shell: "Shell", shellSub: "Steel · FRP · PP", channel: "Channel", tubeSheet: "Graphite tube sheet",
      tubes: "Graphite tubes", baffles: "Baffles", baffleSub: "Shell side", tube: "Impervious graphite tube",
      tubeSub: "Ø 12–38 mm", tubeSheetSub: "Corrosion resistant", shellIn: "Shell side in",
      shellOut: "Shell side out", tubeIn: "Tube side in", tubeOut: "Tube side out",
    },
  },
  gu: {
    aria: "ગ્રેફાઇટ શેલ અને ટ્યુબ હીટ એક્સચેન્જર",
    eyebrow: "હીટ એક્સચેન્જ સોલ્યુશન્સ",
    title: <>ગ્રેફાઇટ શેલ અને ટ્યુબ {em("હીટ એક્સચેન્જર")}</>,
    lede: "કાટ પ્રતિરોધક. ઉચ્ચ થર્મલ કાર્યક્ષમતા. વિશ્વસનીય પ્રદર્શન. નાશિકમાં એક જ છત નીચે ડિઝાઇન, ઉત્પાદન અને પરીક્ષણ.",
    cue: "ખોલીને જોવા માટે સ્ક્રોલ કરો",
    chapters: [
      { eyebrow: "01  શેલ અને ટ્યુબ", rail: "શેલ અને ટ્યુબ", heading: <>શેલ અને ટ્યુબ {em("હીટ એક્સચેન્જર્સ")}</>,
        body: "ગ્રેફાઇટ ટ્યુબના બંડલની આસપાસ સ્ટીલ, FRP અથવા PP શેલ, જે ગ્રેફાઇટ ટ્યુબ શીટ્સ વચ્ચે જકડાયેલું છે અને બેફલ્સ દ્વારા દિશા પામે છે. મુખ્ય કામ ક્યારેય આઉટસોર્સ થતું નથી." },
      { eyebrow: "02  ગ્રેફાઇટ", rail: "ગ્રેફાઇટ", heading: <>ગ્રેફાઇટ {em("ટેકનોલોજી")}</>,
        body: "જ્યાં એસિડ સ્ટીલને પણ ખાઈ જાય છે ત્યાં શ્રેષ્ઠ રાસાયણિક સુસંગતતા માટે ઇમ્પર્વિયસ ગ્રેફાઇટ ટ્યુબ અને ટ્યુબ શીટ્સ. એસિડ કૂલિંગ, ક્લોર-આલ્કલી, ફાર્મા અને ફાઇન કેમિકલ્સ માટે બનાવેલ." },
      { eyebrow: "03  થર્મલ ડિઝાઇન", rail: "થર્મલ", heading: <>ચોક્કસ {em("થર્મલ")} ડિઝાઇન</>,
        body: "સાચો કાઉન્ટર-ફ્લો. ગરમ શેલ સાઇડ પ્રવાહ સેગમેન્ટલ બેફલ્સ વચ્ચેથી જમણેથી ડાબે વહે છે, જ્યારે ઠંડો ટ્યુબ સાઇડ પ્રવાહ ગ્રેફાઇટ ટ્યુબમાંથી ડાબેથી જમણે સીધો વહે છે, જેથી સમગ્ર લંબાઈમાં તાપમાનનો તફાવત વધુ રહે છે." },
      { eyebrow: "04  લાઇફસાયકલ", rail: "લાઇફસાયકલ", heading: <>લાઇફસાયકલ {em("પર્ફોર્મન્સ")}</>,
        body: "ઓછી જાળવણી, લાંબું સેવા જીવન. દરેક યુનિટ શોપમાંથી નીકળે તે પહેલાં ASME / IS 2825 મુજબ ચકાસવામાં આવે છે." },
    ],
    chips: ["ટ્યુબ Ø 12–38 mm", "ઇમ્પર્વિયસ ગ્રેફાઇટ", "ઉચ્ચ થર્મલ વાહકતા"],
    legend: ["શેલ સાઇડ પ્રવાહ, ગરમ", "ટ્યુબ સાઇડ પ્રવાહ, ઠંડો"],
    specs: ["ડિઝાઇન દબાણ, મહત્તમ", "ડિઝાઇન તાપમાન", "હીટ ટ્રાન્સફર વિસ્તાર", "ટ્યુબ વ્યાસ"],
    cta: "ક્વોટની વિનંતી કરો",
    rail: "પ્રકરણો",
    labels: {
      shell: "શેલ", shellSub: "સ્ટીલ · FRP · PP", channel: "ચેનલ", tubeSheet: "ગ્રેફાઇટ ટ્યુબ શીટ",
      tubes: "ગ્રેફાઇટ ટ્યુબ", baffles: "બેફલ્સ", baffleSub: "શેલ સાઇડ", tube: "ઇમ્પર્વિયસ ગ્રેફાઇટ ટ્યુબ",
      tubeSub: "Ø 12–38 mm", tubeSheetSub: "કાટ પ્રતિરોધક", shellIn: "શેલ સાઇડ ઇનલેટ",
      shellOut: "શેલ સાઇડ આઉટલેટ", tubeIn: "ટ્યુબ સાઇડ ઇનલેટ", tubeOut: "ટ્યુબ સાઇડ આઉટલેટ",
    },
  },
  te: {
    aria: "గ్రాఫైట్ షెల్ & ట్యూబ్ హీట్ ఎక్స్ఛేంజర్",
    eyebrow: "హీట్ ఎక్స్ఛేంజ్ పరిష్కారాలు",
    title: <>గ్రాఫైట్ షెల్ &amp; ట్యూబ్ {em("హీట్ ఎక్స్ఛేంజర్")}</>,
    lede: "తుప్పు నిరోధకం. అధిక థర్మల్ సామర్థ్యం. నమ్మదగిన పనితీరు. నాసిక్‌లో ఒకే పైకప్పు కింద డిజైన్, తయారీ మరియు పరీక్ష.",
    cue: "విడదీసి చూడటానికి స్క్రోల్ చేయండి",
    chapters: [
      { eyebrow: "01  షెల్ & ట్యూబ్", rail: "షెల్ & ట్యూబ్", heading: <>షెల్ &amp; ట్యూబ్ {em("హీట్ ఎక్స్ఛేంజర్స్")}</>,
        body: "గ్రాఫైట్ ట్యూబ్‌ల బండిల్ చుట్టూ స్టీల్, FRP లేదా PP షెల్, గ్రాఫైట్ ట్యూబ్ షీట్‌ల మధ్య బిగించబడి, బాఫిల్స్ ద్వారా మార్గనిర్దేశం చేయబడుతుంది. ప్రధాన పనులను మేము బయటికి అప్పగించము." },
      { eyebrow: "02  గ్రాఫైట్", rail: "గ్రాఫైట్", heading: <>గ్రాఫైట్ {em("టెక్నాలజీ")}</>,
        body: "ఆమ్లాలు స్టీల్‌ను కూడా తినేసే చోట అత్యుత్తమ రసాయన అనుకూలత కోసం ఇంపర్వియస్ గ్రాఫైట్ ట్యూబ్‌లు మరియు ట్యూబ్ షీట్‌లు. యాసిడ్ కూలింగ్, క్లోర్-ఆల్కలీ, ఫార్మా మరియు ఫైన్ కెమికల్స్ కోసం నిర్మించబడింది." },
      { eyebrow: "03  థర్మల్ డిజైన్", rail: "థర్మల్", heading: <>ఖచ్చితమైన {em("థర్మల్")} డిజైన్</>,
        body: "నిజమైన కౌంటర్-ఫ్లో. వేడి షెల్ సైడ్ ప్రవాహం సెగ్మెంటల్ బాఫిల్స్ మధ్య కుడి నుండి ఎడమకు సాగుతుంది, చల్లని ట్యూబ్ సైడ్ ప్రవాహం గ్రాఫైట్ ట్యూబ్‌ల ద్వారా ఎడమ నుండి కుడికి నేరుగా వెళ్తుంది, దీంతో మొత్తం పొడవునా ఉష్ణోగ్రత వ్యత్యాసం ఎక్కువగా ఉంటుంది." },
      { eyebrow: "04  లైఫ్‌సైకిల్", rail: "లైఫ్‌సైకిల్", heading: <>లైఫ్‌సైకిల్ {em("పెర్ఫార్మెన్స్")}</>,
        body: "తక్కువ నిర్వహణ, సుదీర్ఘ సేవా జీవితం. ప్రతి యూనిట్ షాప్ నుండి బయటికి వెళ్లే ముందు ASME / IS 2825 ప్రకారం ధృవీకరించబడుతుంది." },
    ],
    chips: ["ట్యూబ్ Ø 12–38 mm", "ఇంపర్వియస్ గ్రాఫైట్", "అధిక థర్మల్ వాహకత"],
    legend: ["షెల్ సైడ్ ప్రవాహం, వేడి", "ట్యూబ్ సైడ్ ప్రవాహం, చల్లని"],
    specs: ["డిజైన్ పీడనం, గరిష్టం", "డిజైన్ ఉష్ణోగ్రత", "ఉష్ణ బదిలీ వైశాల్యం", "ట్యూబ్ వ్యాసం"],
    cta: "కొటేషన్ అభ్యర్థించండి",
    rail: "అధ్యాయాలు",
    labels: {
      shell: "షెల్", shellSub: "స్టీల్ · FRP · PP", channel: "ఛానల్", tubeSheet: "గ్రాఫైట్ ట్యూబ్ షీట్",
      tubes: "గ్రాఫైట్ ట్యూబ్‌లు", baffles: "బాఫిల్స్", baffleSub: "షెల్ సైడ్", tube: "ఇంపర్వియస్ గ్రాఫైట్ ట్యూబ్",
      tubeSub: "Ø 12–38 mm", tubeSheetSub: "తుప్పు నిరోధకం", shellIn: "షెల్ సైడ్ ఇన్‌లెట్",
      shellOut: "షెల్ సైడ్ అవుట్‌లెట్", tubeIn: "ట్యూబ్ సైడ్ ఇన్‌లెట్", tubeOut: "ట్యూబ్ సైడ్ అవుట్‌లెట్",
    },
  },
};

type Exchanger = { setLabels: (text: Labels) => void; destroy: () => void };

const scrollTo = (y: number) => {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, { duration: 2.2 });
  else window.scrollTo({ top: y, behavior: "smooth" });
};

export default function Services({ onViewChange, introDone }: { onViewChange?: (view: View) => void; introDone: boolean }) {
  const { language } = useTranslation();
  const c = COPY[language];
  const rootRef = useRef<HTMLElement>(null);
  const exchangerRef = useRef<Exchanger | null>(null);
  const labelsRef = useRef(c.labels);
  labelsRef.current = c.labels;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // three.js and the scene are built ahead of the visitor. With a mouse, 4+ CPU
  // threads and 8GB (a desktop or a decent laptop; not a 2-thread Celeron or a
  // 4GB Pentium/Chromebook) that is during the intro, while the page can't
  // scroll yet: its slices are short enough (~15ms) to leave the intro's
  // lines smooth, and it is done ~2s in. Started 2s after the intro, as it
  // was, it held up frames of the hero's orbit draw-in, and a visitor who
  // scrolled in its last ~2s met its WebGL warm-up, which stalled along with
  // the pain-point and case cards' first paint. On a return to Home (no
  // intro) it starts 2s in.
  // Elsewhere (touch, slower CPUs, Save-Data) it waits for the first quiet
  // moment (0.5s without a scroll, touch, key or mouse move) once the hero's
  // orbit has drawn itself in or the hero is scrolled away. The draw-in
  // (preloader-orbit.json / mobile-orbit-form.json, Hero.tsx) ends ~6.2s after
  // the intro, ~8.6s after a return to Home, and the crossfade to the loop runs
  // ~2s more: 9s covers both. There the build's slices are longer: started by
  // the scroll, as it used to be once the section was 2500px away, they hit the
  // approach to the section; during the draw-in they froze the orbit; started
  // from a tap they held that tap up. Someone who scrolls on without a pause
  // gets it once the section is 1200px away (2000px, on a 1080p screen, came
  // before the hero had even left the screen). Never before 2s after the intro
  // (on those CPUs its slices froze the intro's lines) or in a hidden tab; with
  // Save-Data on, not before the section is 2500px away.
  const introRef = useRef(introDone);
  introRef.current = introDone;
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false, started = false, poll = 0, last = performance.now(), from = 0;
    const eager = !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const ACTIVITY = ["scroll", "wheel", "pointermove", "pointerdown", "keydown", "touchstart", "visibilitychange"];
    const poke = () => { last = performance.now(); };
    ACTIVITY.forEach((t) => addEventListener(t, poke, { passive: true }));
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8; // Chromium only
    const desktop = eager && matchMedia("(pointer: fine)").matches && navigator.hardwareConcurrency >= 4 && memory >= 8;
    const check = () => {
      const now = performance.now();
      if (!from && introRef.current) from = now + 2000; // 2s after the intro (or the return to Home)
      if (!from || now < from) { poll = window.setTimeout(check, 250); return; }
      const drawnIn = from + 7000, away = root.getBoundingClientRect().top - innerHeight;
      const settled = now > drawnIn || scrollY > innerHeight * 0.75;
      // Short screens start within 1200px: there it waits for a scroll or the draw-in.
      const due = away < 1200 && (scrollY > 0 || now > drawnIn);
      const quiet = now - last > 500 && (eager ? settled : away < 2500);
      if (!document.hidden && (desktop || due || quiet)) start();
      else poll = window.setTimeout(check, 250);
    };
    const stop = () => {
      clearTimeout(poll);
      ACTIVITY.forEach((t) => removeEventListener(t, poke));
    };
    const start = async (context?: WebGL2RenderingContext | null) => {
      if (started || cancelled) return;
      started = true;
      stop();
      try {
        const { mountExchanger } = await import("../three/graphiteHx.js");
        if (cancelled) return;
        const labels = labelsRef.current;
        const exchanger: Exchanger = await mountExchanger(root, {
          context,
          labelText: labels,
          scrollTo,
          onReady: () => setReady(true),
          isCancelled: () => cancelled,
        });
        if (cancelled) exchanger.destroy();
        else {
          exchangerRef.current = exchanger;
          if (labelsRef.current !== labels) exchanger.setLabels(labelsRef.current); // language switched mid-build
        }
      } catch (err) {
        if (cancelled) return; // left the page mid-build: the build undid itself
        // No WebGL (or the chunk failed to load): show the chapters as text.
        console.error("3D heat exchanger unavailable", err);
        setFailed(true);
      }
    };
    // Its WebGL context is made now, while the intro is still black: made in the
    // build, it held one of the intro's frames for 15-50 ms. three.js's own
    // settings, bar the GPU preference, are WebGL's defaults.
    if (desktop && !introRef.current && !document.hidden) start(root.querySelector("canvas")!.getContext("webgl2", { powerPreference: "high-performance" }));
    else check();
    return () => {
      cancelled = true;
      stop();
      exchangerRef.current?.destroy();
      exchangerRef.current = null;
    };
  }, []);

  useEffect(() => {
    exchangerRef.current?.setLabels(c.labels);
  }, [c.labels]);

  const order = () => { onViewChange?.("order"); window.scrollTo(0, 0); };
  const [ch1, ch2, ch3, ch4] = c.chapters;

  return (
    <section
      ref={rootRef}
      className={`hx${ready ? " is-ready" : ""}${failed ? " is-static" : ""}`}
      aria-label={c.aria}
    >
      <div className="hx-sticky">
        <canvas aria-hidden="true" />
        <div className="hx-labels" data-labels aria-hidden="true" />
        <div className="hx-progress" aria-hidden="true"><i data-progress /></div>
        <GridLine className="absolute bg-[var(--ink)] hx-line" />
        <div className="hx-fade" aria-hidden="true" />

        <div className="hx-copy">
          <article className="ch hero" data-ch="hero"><div>
            <p className="eyebrow">{c.eyebrow}</p>
            <h2 className="hx-title">{c.title}</h2>
            <p className="lede">{c.lede}</p>
          </div></article>

          <article className="ch" data-ch="1"><div>
            <p className="eyebrow">{ch1.eyebrow}</p>
            <h3 className="hx-heading">{ch1.heading}</h3>
            <p className="body">{ch1.body}</p>
          </div></article>

          <article className="ch" data-ch="2"><div>
            <p className="eyebrow">{ch2.eyebrow}</p>
            <h3 className="hx-heading">{ch2.heading}</h3>
            <p className="body">{ch2.body}</p>
            <div className="chips">{c.chips.map((chip) => <span key={chip}>{chip}</span>)}</div>
          </div></article>

          <article className="ch" data-ch="3"><div>
            <p className="eyebrow">{ch3.eyebrow}</p>
            <h3 className="hx-heading">{ch3.heading}</h3>
            <p className="body">{ch3.body}</p>
            <div className="legend">
              <span className="h"><i />{c.legend[0]}</span>
              <span className="c"><i />{c.legend[1]}</span>
            </div>
          </div></article>

          <article className="ch" data-ch="4"><div>
            <p className="eyebrow">{ch4.eyebrow}</p>
            <h3 className="hx-heading">{ch4.heading}</h3>
            <p className="body">{ch4.body}</p>
            <div className="specs">
              <div><strong><span data-count="10">0</span>&nbsp;bar(g)</strong><small>{c.specs[0]}</small></div>
              <div><strong>−20 / <span data-count="150">0</span>&nbsp;°C</strong><small>{c.specs[1]}</small></div>
              <div><strong>1–<span data-count="500">0</span>&nbsp;m²</strong><small>{c.specs[2]}</small></div>
              <div><strong>12–<span data-count="38">0</span>&nbsp;mm</strong><small>{c.specs[3]}</small></div>
            </div>
            <button type="button" className="cta group" onClick={order}>
              <i><PlusIcon size={12} className="transition-transform duration-500 ease-out group-hover:rotate-180" /></i>
              {c.cta}
            </button>
          </div></article>
        </div>

        <ol className="rail" aria-label={c.rail}>
          {c.chapters.map((chapter, i) => (
            <li key={i}><button type="button" data-go={i + 1}><span>{`0${i + 1}`}</span>{chapter.rail}</button></li>
          ))}
        </ol>
        <div className="cue" data-cue aria-hidden="true">{c.cue}<i /></div>
      </div>

      {/* The stretch of scroll where the stage is dark, for the navbar's
          .section-dark check. See .hx-dark-band in index.css. */}
      <div className="hx-dark-band section-dark" aria-hidden="true" />
    </section>
  );
}
