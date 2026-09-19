import { useTranslation } from "../providers/LanguageContext";
import { PlusIcon, CloseIcon, StarIcon } from "../ui/icons";
import GridLine from "../ui/GridLine";

const CARD = "bg-white rounded-2xl p-5 md:p-6 flex items-start gap-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)]";
const BADGE = "w-8 h-8 rounded-xl flex items-center justify-center shrink-0";
const CARD_TEXT = "font-display text-[14px] md:text-[15px] text-black/90 leading-[1.5] mt-1 font-medium";

export default function CTASection({ onNavigate }: { onNavigate?: () => void }) {
  const { language, t } = useTranslation();

  const localizedComparisons = [
    {
      bad: t("cta_row_1_bad"),
      good: t("cta_row_1_good")
    },
    {
      bad: t("cta_row_2_bad"),
      good: t("cta_row_2_good")
    },
    {
      bad: t("cta_row_3_bad"),
      good: t("cta_row_3_good")
    },
    {
      bad: t("cta_row_4_bad"),
      good: t("cta_row_4_good")
    }
  ];

  return (
    <section className="relative bg-[#F5F5F0] pt-8 md:pt-12 pb-6 md:pb-8">
      {/* Global Vertical line */}
      <GridLine />

      {/* Top horizontal border to seamlessly connect with Testimonials */}
      <div className="hidden md:block absolute top-0 right-0 h-[1.5px] bg-black z-20 pointer-events-none" style={{ left: "max(1.5rem, min(5vw, 4rem))" }} />

      <div className="md:ml-[max(1.5rem,min(5vw,4rem))] px-6 md:px-12 relative z-10 h-full mt-4 md:mt-8">
        
        {/* The Peach Box */}
        <div className="bg-[#FFF3ED] rounded-[2rem] p-8 md:p-12 lg:p-16 relative overflow-hidden">
          
          {/* Black Swoosh Background Graphic */}
          <div className="max-md:hidden absolute top-[15%] right-[-15%] w-[800px] h-[1000px] border-[1px] border-black/10 rounded-[50%] -rotate-[15deg] pointer-events-none z-0" />

          {/* Header */}
          <div className="text-center relative z-10 max-w-[800px] mx-auto mb-16">
            <h2 className="font-display font-medium text-[clamp(2rem,4vw,3.75rem)] text-black leading-[1.05] tracking-tight mb-5">
              {t("cta_title_1")} <br />
              <em className="font-accent font-normal tracking-normal italic">{t("cta_title_2")}</em>
            </h2>
            <p className="font-display text-[15px] md:text-[16px] text-black/80 max-w-[560px] mx-auto leading-[1.6] font-medium">
              {t("cta_subtext")}
            </p>
          </div>

          {/* Comparison Table

              One flat list of 10 items — heading, four cards, heading, four
              cards — laid out two ways. Stacked below md, so each heading sits
              directly above the four cards it describes, which is the only
              reading order that makes sense in one column. From md the same
              list becomes a five-row grid filled COLUMN-first, which puts the
              catalog side in the left column and the Jupiter side in the
              right, each pair sharing a row and therefore a height. The rows
              are auto-sized on purpose: grid-rows-5 would be 1fr tracks and
              would level every row to the tallest card. */}
          <div className="relative z-10 max-w-[1000px] mx-auto flex flex-col gap-3.5 md:grid md:grid-cols-2 md:grid-rows-[repeat(5,auto)] md:grid-flow-col md:gap-x-12 md:gap-y-3.5">

            {/* Left Header */}
            <div className="flex flex-col items-center text-center md:mb-2.5">
              <h3 className="font-display font-semibold text-[20px] md:text-[22px] text-black">{t("cta_table_isolated_title")}</h3>
              <p className="font-display text-[13px] md:text-[14px] text-black/50 mt-1">{t("cta_table_isolated_sub")}</p>
            </div>

            {localizedComparisons.map((item, i) => (
              <div key={`bad-${i}`} className={CARD}>
                <div className={`${BADGE} bg-[#FFE9E0] text-[#FF5A00]`}>
                  <CloseIcon size={12} />
                </div>
                <p className={CARD_TEXT}>{item.bad}</p>
              </div>
            ))}

            {/* Right Header */}
            <div className="flex flex-col items-center text-center relative max-md:mt-7 md:mb-2.5">
              {/* Spark Icon — floated out to the side from md, where there is
                  room for it; inline beside the heading on a phone. */}
              <div className="max-md:hidden absolute -left-10 lg:-left-12 top-0 w-10 h-10 text-black">
                <StarIcon className="w-full h-full text-black" />
              </div>
              <h3 className="font-display font-semibold text-[20px] md:text-[22px] text-black">
                <span className="md:hidden inline-block align-[-0.15em] w-[18px] h-[18px] mr-1.5">
                  <StarIcon className="w-full h-full text-black" />
                </span>
                {t("cta_table_wgb_title")}
              </h3>
              <p className="font-display text-[13px] md:text-[14px] text-black/50 mt-1">{t("cta_table_wgb_sub")}</p>
            </div>

            {localizedComparisons.map((item, i) => (
              <div key={`good-${i}`} className={CARD}>
                <div className={`${BADGE} bg-black text-white`}>
                  <PlusIcon size={12} />
                </div>
                <p className={CARD_TEXT}>{item.good}</p>
              </div>
            ))}
          </div>
          
          <div className="mt-16 flex justify-center relative z-10">
            <button 
              onClick={onNavigate || (() => { window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); })}
              className="group inline-flex items-center gap-3 bg-black text-white rounded-full font-display font-medium text-[15px] pr-5 pl-1.5 py-1.5 transition-all duration-500 ease-out hover:scale-[1.04] active:scale-[0.97] hover:shadow-xl hover:bg-neutral-800 shadow-lg shadow-black/10"
            >
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-white text-black transition-all duration-500 ease-out group-hover:scale-110">
                <PlusIcon size={12} />
              </span>
              {t("cta_btn")}
            </button>
          </div>

        </div>

      </div>
    </section>
  );
}
