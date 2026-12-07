"use client";

import { useState } from "react";
import clsx from "clsx";
import { Gauge } from "lucide-react";
import type { Locale } from "@/content/site-texts";
import { CtaLink } from "../primitives";
import { RANGES } from "./BmiCalculator";
import { Field, inputClass } from "./form";

// A short BMI calculator for the home page: weight and height in, the number
// and its range out, then the gym's free first visit. The full calculator
// (age, weight training, the table of ranges) stays on its own page.

const copy = {
  th: {
    title: "ลองคำนวณ BMI ตรงนี้เลย",
    weight: "น้ำหนัก (กิโลกรัม)",
    height: "ส่วนสูง (เซนติเมตร)",
    empty: "ใส่น้ำหนักและส่วนสูง แล้วค่า BMI จะขึ้นตรงนี้",
    yourBmi: "ค่า BMI ของคุณ",
    healthy: (low: string, high: string) => `ช่วงน้ำหนักปกติสำหรับส่วนสูงนี้คือ ${low} ถึง ${high} กิโลกรัม`,
    note: "เกณฑ์สำหรับผู้ใหญ่ชาวเอเชีย BMI แยกกล้ามเนื้อกับไขมันไม่ได้",
    // Same offer as on the full calculator page.
    offer: "ครั้งแรกมาเล่นฟรี และวัดองค์ประกอบร่างกายด้วยเครื่อง InBody ฟรี",
    cta: "ทักไลน์ถามเรื่องมาวัด",
    full: "ดูแบบละเอียด",
    scale: "ตำแหน่งของค่า BMI บนเกณฑ์",
    lineMessage: (bmi: string, label: string) => `สนใจมาเล่นฟรีและวัด InBody ครั้งแรก ค่า BMI ของฉันคือ ${bmi} (${label})`,
  },
  en: {
    title: "Try the BMI calculator here",
    weight: "Weight (kg)",
    height: "Height (cm)",
    empty: "Enter your weight and height and your BMI appears here",
    yourBmi: "Your BMI",
    healthy: (low: string, high: string) => `The normal weight range for this height is ${low} to ${high} kg`,
    note: "Asia-Pacific ranges for adults. BMI cannot tell muscle from fat.",
    offer: "Your first visit is free to train, and the InBody body composition scan is free too.",
    cta: "Ask us on LINE about a scan",
    full: "See the full version",
    scale: "Where your BMI sits on the scale",
    lineMessage: (bmi: string, label: string) => `I'm interested in the free first visit and InBody scan. My BMI is ${bmi} (${label})`,
  },
};

// The scale drawn under the result runs from 15 to 35; the marker stops at either end.
const SCALE_MIN = 15;
const SCALE_MAX = 35;
const BAR_TONES = ["bg-[#7fb7ff]", "bg-mint", "bg-volt", "bg-[#ff9b4a]", "bg-coral"];

export function BmiQuick({ locale, lineId, lineHref, fullHref }: { locale: Locale; lineId: string; lineHref: string; fullHref: string }) {
  const c = copy[locale];
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");

  const kg = Number.parseFloat(weight);
  const cm = Number.parseFloat(height);
  const valid = kg >= 20 && kg <= 300 && cm >= 100 && cm <= 230;
  const metres = cm / 100;
  const bmi = valid ? kg / (metres * metres) : null;
  const range = bmi === null ? null : RANGES.find((r) => bmi < r.max)!;
  const marker = bmi === null ? 0 : ((Math.min(SCALE_MAX, Math.max(SCALE_MIN, bmi)) - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;

  // LINE official accounts (ids starting with @) can open a chat with the text already typed in.
  const chatHref =
    bmi !== null && range !== null && lineId.startsWith("@")
      ? `https://line.me/R/oaMessage/${lineId}/?${encodeURIComponent(c.lineMessage(bmi.toFixed(1), range[locale]))}`
      : lineHref;

  return (
    <div className="flex h-full flex-col rounded-[4px] border border-volt/35 bg-panel p-5 md:p-7">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-volt/[0.12] text-volt">
          <Gauge className="size-[22px]" strokeWidth={1.8} />
        </span>
        <div>
          <p className="font-heading text-[13px] tracking-[0.22em] text-volt md:text-[14px]">BMI</p>
          <h3 className="text-[1.25rem] font-semibold leading-snug text-text-hi md:text-[1.45rem]">{c.title}</h3>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Field label={c.weight} htmlFor="quick-bmi-weight">
          <input id="quick-bmi-weight" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="65" className={inputClass} />
        </Field>
        <Field label={c.height} htmlFor="quick-bmi-height">
          <input id="quick-bmi-height" inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="170" className={inputClass} />
        </Field>
      </div>

      <div aria-live="polite" className="mt-5 flex min-h-[170px] flex-1 flex-col border-t border-white/10 pt-5">
        {bmi === null || !range ? (
          <p className="my-auto text-center font-light text-text-lo">
            {c.empty}
            <a href={fullHref} className="mt-2 block text-[15px] font-medium underline underline-offset-4 transition hover:text-volt">
              {c.full}
            </a>
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
              <p className="font-heading text-[4.25rem] leading-[0.9] tracking-wide text-text-hi tabular-nums">
                <span className="sr-only">{c.yourBmi} </span>
                {bmi.toFixed(1)}
              </p>
              <p className={clsx("pb-1 text-[1.35rem] font-semibold", range.tone)}>{range[locale]}</p>
            </div>
            {/* The five ranges as one bar, each as wide as its share of the scale, with a marker at this BMI. */}
            <div role="img" aria-label={c.scale} className="relative mt-4">
              <div className="flex h-2 gap-[2px] overflow-hidden rounded-full">
                {RANGES.map((r, i) => {
                  const from = i === 0 ? SCALE_MIN : RANGES[i - 1].max;
                  const to = Math.min(SCALE_MAX, r.max);
                  return <span key={r.key} className={clsx("h-full", BAR_TONES[i], range !== r && "opacity-35")} style={{ flexGrow: to - from }} />;
                })}
              </div>
              <span
                className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-base bg-text-hi transition-[left] duration-500 ease-out motion-reduce:transition-none"
                style={{ left: `${marker}%` }}
              />
            </div>
            <p className="mt-3.5 text-[14.5px] font-light leading-relaxed text-text-lo">
              {c.healthy((18.5 * metres * metres).toFixed(1), (22.9 * metres * metres).toFixed(1))}
            </p>
            <p className="mt-3 text-[14.5px] leading-relaxed text-text-hi">{c.offer}</p>
            <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2.5">
              <CtaLink href={chatHref} external>
                {c.cta}
              </CtaLink>
              <a href={fullHref} className="text-[15px] font-medium text-text-lo underline underline-offset-4 transition hover:text-volt">
                {c.full}
              </a>
            </div>
          </>
        )}
      </div>
      <p className="mt-4 text-[12.5px] font-light leading-relaxed text-text-faint">{c.note}</p>
    </div>
  );
}
