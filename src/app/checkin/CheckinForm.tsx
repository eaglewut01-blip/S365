"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { CircleCheck, CircleX, Dumbbell, HeartPulse, Users } from "lucide-react";
import { selfCheckin, type CheckinResult } from "@/lib/actions/self-checkin";
import { formatDateTh, formatTimeTh } from "@/lib/dates";
import { ACTIVITIES } from "@/lib/labels";
import type { VisitActivity } from "@/types/database";

const ACTIVITY_ICON: Record<VisitActivity, typeof Dumbbell> = { weights: Dumbbell, cardio: HeartPulse, class: Users };

// Thai, or English for members from abroad. The choice stays on this device.
type Lang = "th" | "en";
const T = {
  th: {
    title: "เช็กอินเข้ายิม",
    hello: (n: string) => `สวัสดีคุณ${n}`,
    phone: "เบอร์โทรที่ลงทะเบียนไว้ (กรอกครั้งแรกครั้งเดียว)",
    name: "ชื่อที่ลงทะเบียนไว้กับยิม (กรอกครั้งแรกครั้งเดียว)",
    namePlaceholder: "เช่น John Smith",
    useName: "ไม่มีเบอร์โทร เช็กอินด้วยชื่อ",
    usePhone: "เช็กอินด้วยเบอร์โทร",
    pick: "วันนี้มาเล่นอะไร กดเพื่อเช็กอิน",
    working: "กำลังเช็กอิน...",
    notYou: (n: string) => `ไม่ใช่คุณ${n} ใช้ชื่อหรือเบอร์อื่น`,
    activity: { weights: "เวท", cardio: "คาร์ดิโอ", class: "เข้าคลาส" } as Record<VisitActivity, string>,
    reason: {
      bad_link: "QR นี้ใช้ไม่ได้แล้ว กรุณาสแกนป้ายที่หน้าเคาน์เตอร์อีกครั้ง",
      bad_phone: "กรอกเบอร์โทรให้ครบ 10 หลัก",
      bad_name: "กรอกชื่อให้ยาวกว่านี้ อย่างน้อย 4 ตัวอักษร",
      not_found: "ไม่พบข้อมูลนี้ในระบบสมาชิก กรุณาแจ้งพนักงานที่เคาน์เตอร์",
      ask_staff: "ข้อมูลนี้ตรงกับสมาชิกมากกว่าหนึ่งคน กรุณาแจ้งพนักงานที่เคาน์เตอร์ หรือพิมพ์ชื่อเต็ม",
      not_ready: "ยังเช็กอินด้วยชื่อไม่ได้ กรุณาแจ้งพนักงานที่เคาน์เตอร์",
      error: "ระบบขัดข้อง ลองใหม่อีกครั้ง หรือแจ้งพนักงานที่เคาน์เตอร์",
    } as Record<string, string>,
    blockedTitle: "ยังเช็กอินไม่ได้",
    blocked: {
      expired: "สมาชิกของคุณหมดอายุแล้ว และไม่มีชั่วโมง PT เหลือ จึงยังเช็กอินไม่ได้ ติดต่อเคาน์เตอร์เพื่อต่ออายุได้เลย",
      frozen: "สมาชิกของคุณอยู่ระหว่างพักการใช้ จึงยังเช็กอินไม่ได้ กรุณาแจ้งพนักงานที่เคาน์เตอร์",
      no_package: "ยังไม่พบแพ็กเกจสมาชิกหรือชั่วโมง PT ของคุณ จึงยังเช็กอินไม่ได้ กรุณาติดต่อเคาน์เตอร์",
    },
    expiredOn: (d: string) => `หมดอายุเมื่อ ${d}`,
    done: "เช็กอินแล้ว",
    already: "เช็กอินไว้แล้ว",
    entered: (n: string, t: string) => `คุณ${n} · เข้า ${t} น.`,
    membership: "สมาชิกรายเดือน",
    expiredShort: "หมดอายุแล้ว",
    endsToday: "หมดวันนี้",
    daysLeft: (d: number) => `เหลือ ${d} วัน`,
    until: (d: string) => `ถึง ${d}`,
    none: "ไม่มี",
    pt: "ชั่วโมง PT คงเหลือ",
    hours: (h: number) => `${h} ชั่วโมง`,
    bought: (h: number) => `จากที่ซื้อ ${h} ชั่วโมง`,
    next: "ครั้งหน้าสแกนแล้วกดปุ่มได้เลย ไม่ต้องกรอกอีก",
    promo: "โปรโมชั่นสำหรับคุณ",
    promoAsk: "สนใจแจ้งพนักงานที่เคาน์เตอร์ได้เลย",
  },
  en: {
    title: "Gym check-in",
    hello: (n: string) => `Hello ${n}`,
    phone: "Your registered phone number (first time only)",
    name: "The name you registered with (first time only)",
    namePlaceholder: "e.g. John Smith",
    useName: "No phone number? Check in with your name",
    usePhone: "Check in with a phone number",
    pick: "What are you training today? Tap to check in",
    working: "Checking in...",
    notYou: (n: string) => `Not ${n}? Use another name or number`,
    activity: { weights: "Weights", cardio: "Cardio", class: "Class" } as Record<VisitActivity, string>,
    reason: {
      bad_link: "This QR code no longer works. Please scan the sign at the front desk again.",
      bad_phone: "Please enter the full phone number.",
      bad_name: "Please type at least 4 letters of your name.",
      not_found: "We could not find you in our members. Please ask at the front desk.",
      ask_staff: "This matches more than one member. Please type your full name, or ask at the front desk.",
      not_ready: "Checking in by name is not available yet. Please ask at the front desk.",
      error: "Something went wrong. Please try again, or ask at the front desk.",
    } as Record<string, string>,
    blockedTitle: "Cannot check in yet",
    blocked: {
      expired: "Your membership has ended and you have no PT hours left. The front desk can renew it for you.",
      frozen: "Your membership is on hold. Please ask at the front desk.",
      no_package: "We could not find a membership or PT hours for you. Please ask at the front desk.",
    },
    expiredOn: (d: string) => `Ended on ${d}`,
    done: "Checked in",
    already: "Already checked in",
    entered: (n: string, t: string) => `${n} · in at ${t}`,
    membership: "Membership",
    expiredShort: "Ended",
    endsToday: "Ends today",
    daysLeft: (d: number) => `${d} days left`,
    until: (d: string) => `until ${d}`,
    none: "None",
    pt: "PT hours left",
    hours: (h: number) => `${h} hours`,
    bought: (h: number) => `of ${h} bought`,
    next: "Next time just scan and tap, no need to type again.",
    promo: "An offer for you",
    promoAsk: "Ask at the front desk to find out more.",
  },
};
type Text = (typeof T)["th"];

const dateFor = (lang: Lang, iso: string) =>
  lang === "th" ? formatDateTh(iso) : new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

type Blocked = Extract<CheckinResult, { reason: "expired" | "frozen" | "no_package" }>;

function PromotionCards({ promotions, t }: { promotions: { title: string; body: string }[]; t: Text }) {
  return promotions.map((promo, i) => (
    <div key={i} className="mt-3 rounded-2xl border border-volt bg-volt/10 p-5">
      <div className="font-body text-[11px] font-semibold tracking-[0.2em] text-volt">{t.promo}</div>
      <div className="mt-1.5 font-body text-[17px] font-semibold text-text-hi">{promo.title}</div>
      {promo.body && <p className="mt-1.5 mb-0 whitespace-pre-line text-[13.5px] leading-relaxed text-text-lo">{promo.body}</p>}
      <div className="mt-2.5 text-[12.5px] text-text-lo">{t.promoAsk}</div>
    </div>
  ));
}

// What is left: shown when let in, and when turned away.
function Balances({ lang, t, expiresOn, daysLeft, ptTotal, ptRemaining }: { lang: Lang; t: Text; expiresOn: string | null; daysLeft: number | null; ptTotal: number; ptRemaining: number }) {
  const expired = daysLeft !== null && daysLeft < 0;
  const soon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
  const ptLow = ptTotal > 0 && ptRemaining <= 2;
  return (
    <div className="mt-5 grid grid-cols-2 gap-3 text-left">
      <div className="rounded-xl border border-border bg-panel-raised px-4 py-3">
        <div className="text-[12.5px] text-text-lo">{t.membership}</div>
        <div className={`mt-1 font-heading text-[22px] leading-none ${expired || daysLeft === null ? "text-coral" : soon ? "text-amber" : "text-text-hi"}`}>
          {daysLeft === null ? t.none : expired ? t.expiredShort : daysLeft === 0 ? t.endsToday : t.daysLeft(daysLeft)}
        </div>
        {expiresOn && <div className="mt-1.5 text-xs text-text-faint">{t.until(dateFor(lang, expiresOn))}</div>}
      </div>
      <div className="rounded-xl border border-border bg-panel-raised px-4 py-3">
        <div className="text-[12.5px] text-text-lo">{t.pt}</div>
        <div className={`mt-1 font-heading text-[22px] leading-none ${ptLow ? "text-amber" : "text-text-hi"}`}>{ptTotal > 0 ? t.hours(ptRemaining) : "-"}</div>
        {ptTotal > 0 && <div className="mt-1.5 text-xs text-text-faint">{t.bought(ptTotal)}</div>}
      </div>
    </div>
  );
}

const daysUntil = (iso: string | null) => {
  if (!iso) return null;
  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
};

function TurnedAway({ result, lang, t }: { result: Blocked; lang: Lang; t: Text }) {
  return (
    <div className="w-full max-w-[400px]">
      <div className="rounded-2xl border border-coral bg-panel p-7 text-center">
        <CircleX size={52} className="mx-auto text-coral" strokeWidth={1.8} />
        <h1 className="m-0 mt-3 font-heading text-[28px] leading-tight tracking-wide text-text-hi">{t.blockedTitle}</h1>
        <p className="mt-2 mb-0 text-[15px] leading-relaxed text-text-lo">
          {lang === "th" ? `คุณ${result.name} ` : `${result.name}, `}
          {t.blocked[result.reason]}
        </p>
        <Balances lang={lang} t={t} expiresOn={result.expires_on} daysLeft={daysUntil(result.expires_on)} ptTotal={result.pt_total ?? 0} ptRemaining={result.pt_remaining ?? 0} />
      </div>
      <PromotionCards promotions={result.promotions} t={t} />
    </div>
  );
}

function Done({ result, lang, t }: { result: Extract<CheckinResult, { ok: true }>; lang: Lang; t: Text }) {
  return (
    <div className="w-full max-w-[400px]">
      <div className="rounded-2xl border border-border bg-panel p-7 text-center">
        <CircleCheck size={52} className="mx-auto text-mint" strokeWidth={1.8} />
        <h1 className="m-0 mt-3 font-heading text-[28px] leading-tight tracking-wide text-text-hi">{result.new ? t.done : t.already}</h1>
        <p className="mt-1.5 mb-0 text-[15px] text-text-lo">
          {t.entered(result.name, formatTimeTh(result.checked_in_at))}
          {result.activity ? ` · ${t.activity[result.activity]}` : ""}
        </p>
        <Balances lang={lang} t={t} expiresOn={result.expires_on} daysLeft={result.days_left} ptTotal={result.pt_total} ptRemaining={result.pt_remaining} />
      </div>
      <p className="mt-3 mb-0 text-center text-[12.5px] text-text-faint">{t.next}</p>
      <PromotionCards promotions={result.promotions} t={t} />
    </div>
  );
}

// How this device checked in last time (phone number or name), so a returning
// member only has to tap what they came to do. Kept in this browser only.
const SAVED_KEY = "s365-checkin";
const LANG_KEY = "s365-lang";
type Saved = { phone?: string; fullName?: string; name: string };

function readSaved(): Saved | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "null");
    if (!saved || typeof saved.name !== "string") return null;
    if (typeof saved.phone === "string" && saved.phone) return { phone: saved.phone, name: saved.name };
    if (typeof saved.fullName === "string" && saved.fullName) return { fullName: saved.fullName, name: saved.name };
    return null;
  } catch {
    return null;
  }
}

function store(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Private browsing: the member types their details each time.
  }
}

function readLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === "th" || saved === "en") return saved;
  } catch {
    // fall through
  }
  return navigator.language?.toLowerCase().startsWith("th") ? "th" : navigator.language ? "en" : "th";
}

const subscribe = () => () => {};

// The saved details can only be read in the browser, so the form is drawn there.
export function CheckinForm({ token }: { token: string }) {
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  return inBrowser ? <CheckinFormInner token={token} /> : <div className="h-[340px] w-full max-w-[400px]" />;
}

function CheckinFormInner({ token }: { token: string }) {
  const [saved, setSaved] = useState(readSaved);
  const [lang, setLang] = useState<Lang>(readLang);
  const [byName, setByName] = useState(false);
  const t = T[lang];
  const [result, formAction, pending] = useActionState(async (prev: CheckinResult | null, formData: FormData) => {
    const res = await selfCheckin(prev, formData);
    const fullName = String(formData.get("full_name") || "").trim();
    if (res.ok) {
      store(SAVED_KEY, JSON.stringify(fullName ? { fullName, name: res.name } : { phone: String(formData.get("phone") || ""), name: res.name }));
    } else if (res.reason === "not_found" || res.reason === "ask_staff" || res.reason === "bad_phone" || res.reason === "bad_name") {
      // The saved details no longer match one member: ask for them again.
      store(SAVED_KEY, null);
      setSaved(null);
    }
    return res;
  }, null);

  const switchLang = (next: Lang) => {
    setLang(next);
    store(LANG_KEY, next);
  };
  const langSwitch = (
    <div className="mb-3 flex justify-end gap-1 text-[12.5px]" role="group" aria-label="Language / ภาษา">
      {(["th", "en"] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => switchLang(l)}
          className={`cursor-pointer rounded-full border px-3 py-1 font-semibold ${lang === l ? "border-volt bg-volt/10 text-volt" : "border-border bg-transparent text-text-lo"}`}
        >
          {l === "th" ? "ไทย" : "English"}
        </button>
      ))}
    </div>
  );

  if (result?.ok) return <div className="w-full max-w-[400px]">{langSwitch}<Done result={result} lang={lang} t={t} /></div>;
  if (result && (result.reason === "expired" || result.reason === "frozen" || result.reason === "no_package")) {
    return <div className="w-full max-w-[400px]">{langSwitch}<TurnedAway result={result} lang={lang} t={t} /></div>;
  }

  const field = "w-full rounded-xl border border-border bg-panel-raised px-4 py-3.5 font-body text-[20px] tracking-wide text-text-hi outline-none placeholder:text-text-faint focus:border-volt";

  return (
    <div className="w-full max-w-[400px]">
      {langSwitch}
      <form action={formAction} className="rounded-2xl border border-border bg-panel p-7">
        <div className="font-heading text-[32px] leading-none tracking-wide text-text-hi">S365</div>
        <div className="mt-[3px] font-body text-[11px] font-semibold tracking-[0.3em] text-volt">FITNESS</div>
        <h1 className="m-0 mt-5 font-body text-[19px] font-semibold text-text-hi">{token && saved ? t.hello(saved.name) : t.title}</h1>

        {token ? (
          <>
            <input type="hidden" name="k" value={token} />
            {saved ? (
              saved.fullName ? <input type="hidden" name="full_name" value={saved.fullName} /> : <input type="hidden" name="phone" value={saved.phone} />
            ) : byName ? (
              <label className="mt-4 block">
                <span className="mb-1.5 block text-[13px] text-text-lo">{t.name}</span>
                <input name="full_name" type="text" autoComplete="name" placeholder={t.namePlaceholder} required minLength={4} maxLength={120} className={field} />
              </label>
            ) : (
              <label className="mt-4 block">
                <span className="mb-1.5 block text-[13px] text-text-lo">{t.phone}</span>
                <input name="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="08x-xxx-xxxx" required className={field} />
              </label>
            )}
            {!saved && (
              <button type="button" onClick={() => setByName((v) => !v)} className="mt-2 cursor-pointer border-none bg-transparent p-0 font-body text-[13px] text-volt underline">
                {byName ? t.usePhone : t.useName}
              </button>
            )}
            {result && !result.ok && <div className="mt-3 text-[13.5px] leading-relaxed text-coral">{t.reason[result.reason] ?? t.reason.error}</div>}
            <div className="mt-5 text-[13px] text-text-lo">{t.pick}</div>
            <div className="mt-2 grid grid-cols-3 gap-2.5">
              {ACTIVITIES.map((activity) => {
                const Icon = ACTIVITY_ICON[activity];
                return (
                  <button
                    key={activity}
                    type="submit"
                    name="activity"
                    value={activity}
                    disabled={pending}
                    className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-volt bg-volt px-2 py-4 font-body text-[15px] font-semibold text-volt-ink hover:brightness-110 disabled:cursor-default disabled:opacity-50"
                  >
                    <Icon size={26} strokeWidth={2} />
                    {t.activity[activity]}
                  </button>
                );
              })}
            </div>
            {pending && <div className="mt-3 text-center text-[13px] text-text-lo">{t.working}</div>}
            {saved && (
              <button
                type="button"
                onClick={() => {
                  store(SAVED_KEY, null);
                  setSaved(null);
                }}
                className="mt-5 block w-full cursor-pointer border-none bg-transparent text-center font-body text-[12.5px] text-text-faint underline hover:text-text-lo"
              >
                {t.notYou(saved.name)}
              </button>
            )}
          </>
        ) : (
          <p className="mt-3 mb-0 text-[14px] leading-relaxed text-text-lo">{t.reason.bad_link}</p>
        )}
      </form>
    </div>
  );
}
