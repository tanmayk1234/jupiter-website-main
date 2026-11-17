import React, { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { useTranslation } from "../providers/LanguageContext";
import { PlusIcon } from "../ui/icons";
import GridLine from "../ui/GridLine";

export default function OrderPage() {
  const { t } = useTranslation();
  const pageRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  // Not shown to anyone. A bot fills in every field it finds, so anything here
  // means the submission did not come from a person.
  const [company, setCompany] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
    material: "graphite",
    type: "shell-tube"
  });

  useEffect(() => {
    gsap.fromTo(pageRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }
    );
  }, []);

  // Kept only as the escape hatch. If the endpoint cannot be reached, the
  // visitor is offered this rather than losing what they typed.
  const mailtoHref = () => {
    const body = [
      `Name: ${formData.name}`,
      `Email: ${formData.email}`,
      `Material: ${formData.material}`,
      `Exchanger type: ${formData.type}`,
      "",
      formData.message,
    ].join("\n");
    return `mailto:admin@jupiterengg.co.in?subject=${encodeURIComponent(
      `Technical enquiry - ${formData.name}`
    )}&body=${encodeURIComponent(body)}`;
  };

  // Posts to contact.php, which sits on this same origin, so the visitor stays
  // on the page and the CSP does not have to allow any outside host.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setErrorMsg("");
    try {
      const res = await fetch("/contact.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, company }),
      });
      // A dev server with no PHP answers the SPA index.html with a 200, so a
      // reply that is not JSON means the endpoint is not really there.
      const data = await res.json().catch(() => null);
      if (!data) {
        throw new Error("We could not reach the server.");
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `The server replied ${res.status}.`);
      }
      setStatus("sent");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "The message could not be sent.");
      setStatus("error");
    }
  };

  return (
    <div ref={pageRef} className="bg-[#F5F5F0] text-black min-h-screen pt-32 pb-24 px-6 md:px-[max(1.5rem,min(5vw,4rem))] font-display">
      {/* Global vertical border line on desktop */}
      <GridLine />

      <div className="max-w-[1100px] mx-auto md:pl-16 relative z-10">
        
        {/* Header */}
        <div className="mb-16 max-w-[800px]">
          <h1 className="font-medium text-[clamp(2.5rem,5.5vw,6rem)] leading-[0.98] tracking-[-0.04em] mb-8">
            {t("order_hero_title_main")}
            <em className="font-accent font-normal tracking-normal italic">{t("order_hero_title_italic")}</em>
          </h1>
          <p className="text-black/60 text-[clamp(15px,1.2vw,18px)] leading-[1.6]">
            {t("order_hero_sub")}
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-3xl border border-black/10 shadow-sm p-6 md:p-10 max-w-[900px] relative">
          {status === "sent" ? (
            <div className="py-16 text-center flex flex-col items-center justify-center gap-6">
              <div className="w-16 h-16 rounded-full bg-black text-white flex items-center justify-center animate-bounce">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div className="flex flex-col gap-2 max-w-[38ch]">
                <h2 className="font-semibold text-2xl tracking-tight">{t("order_form_success")}</h2>
                <p className="text-black/60 text-base leading-relaxed">{t("order_form_success_note")}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-8">

              <input
                type="text"
                name="company"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="hidden"
              />
              
              {/* Contact Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label htmlFor="order-name" className="text-[13px] font-semibold text-black/60">{t("order_form_name")}</label>
                  <input
                    id="order-name"
                    name="name"
                    autoComplete="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="border border-black/10 hover:border-black/30 focus:border-black rounded-xl px-4 py-3 text-[16px] md:text-[14px] bg-transparent outline-none transition-colors"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="order-email" className="text-[13px] font-semibold text-black/60">{t("order_form_email")}</label>
                  <input
                    id="order-email"
                    name="email"
                    autoComplete="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="border border-black/10 hover:border-black/30 focus:border-black rounded-xl px-4 py-3 text-[16px] md:text-[14px] bg-transparent outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Message */}
              <div className="flex flex-col gap-2">
                <label htmlFor="order-message" className="text-[13px] font-semibold text-black/60">{t("order_form_message")}</label>
                <textarea
                  id="order-message"
                  name="message"
                  rows={4}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="border border-black/10 hover:border-black/30 focus:border-black rounded-xl px-4 py-3 text-[16px] md:text-[14px] bg-transparent outline-none transition-colors resize-none font-sans"
                />
              </div>

              {/* Selection Grids: Material & Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-black/5 pt-8">
                {/* Material */}
                <div className="flex flex-col gap-4">
                  <h2 id="order-material" className="font-semibold text-base tracking-tight">{t("order_form_material")}</h2>
                  <div role="radiogroup" aria-labelledby="order-material" className="flex flex-col gap-2.5">
                    {[
                      { id: "graphite", label: "Graphite (Corrosion-Proof)" },
                      { id: "hastelloy", label: "Hastelloy Alloys" },
                      { id: "ss316l", label: "Stainless Steel 316L" },
                      { id: "none", label: "None of the above" }
                    ].map(mat => (
                      <label key={mat.id} className={`flex items-center gap-3 border rounded-xl p-3.5 cursor-pointer transition-all ${
                        formData.material === mat.id ? "border-black bg-black/[0.03]" : "border-black/10 hover:border-black/20"
                      }`}>
                        <input
                          type="radio"
                          name="material"
                          value={mat.id}
                          checked={formData.material === mat.id}
                          onChange={() => setFormData({ ...formData, material: mat.id })}
                          className="w-4.5 h-4.5 accent-black"
                        />
                        <span className="text-[14px] font-medium">{mat.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Exchanger Type */}
                <div className="flex flex-col gap-4">
                  <h2 id="order-type" className="font-semibold text-base tracking-tight">{t("order_form_type")}</h2>
                  <div role="radiogroup" aria-labelledby="order-type" className="flex flex-col gap-2.5">
                    {[
                      { id: "shell-tube", label: "Shell & Tube Exchanger" },
                      { id: "block", label: "Block Type Graphite Exchanger" },
                      { id: "plate", label: "Plate & Frame Exchanger" },
                      { id: "none", label: "None of the above" }
                    ].map(type => (
                      <label key={type.id} className={`flex items-center gap-3 border rounded-xl p-3.5 cursor-pointer transition-all ${
                        formData.type === type.id ? "border-black bg-black/[0.03]" : "border-black/10 hover:border-black/20"
                      }`}>
                        <input
                          type="radio"
                          name="type"
                          value={type.id}
                          checked={formData.type === type.id}
                          onChange={() => setFormData({ ...formData, type: type.id })}
                          className="w-4.5 h-4.5 accent-black"
                        />
                        <span className="text-[14px] font-medium">{type.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {status === "error" && (
                <div className="rounded-xl border border-[#FF5A00]/30 bg-[#FFF3ED] px-4 py-3.5 text-[14px] leading-[1.5]">
                  <p className="font-semibold mb-1">That did not go through.</p>
                  <p className="text-black/70 mb-1">{errorMsg}</p>
                  <a
                    href={mailtoHref()}
                    className="inline-flex items-center min-h-[44px] font-semibold underline underline-offset-4"
                  >
                    Send it as an email instead
                  </a>
                </div>
              )}

              {/* Submit button */}
              <button
                type="submit"
                disabled={status === "sending"}
                className="group inline-flex items-center gap-3 bg-black text-white rounded-full font-display font-medium text-[15px] pr-5 pl-1.5 py-1.5 transition-all duration-500 ease-out hover:scale-[1.04] active:scale-[0.97] hover:shadow-xl hover:bg-neutral-800 self-start disabled:opacity-60 disabled:hover:scale-100 disabled:cursor-wait"
              >
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-white text-black transition-all duration-500 ease-out group-hover:scale-110">
                  <PlusIcon className="text-black transition-transform duration-500 ease-out group-hover:rotate-180" />
                </span>
                {status === "sending" ? "Sending..." : t("order_form_submit")}
              </button>

            </form>
          )}
        </div>

      </div>
    </div>
  );
}
