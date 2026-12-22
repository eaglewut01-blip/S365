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
    hint: "กรอกเพียงช่องเดียว",
    memberName: "ชื่อสมาชิก",
    nameHint: "พิมพ์ชื่อให้ครบตามที่สมัครไว้",
    or: "หรือ",
    phone: "เบอร์โทรศัพท์",
    phoneHint: "เบอร์ที่ใช้สมัคร",
    privateReceipt: "หากต้องการดูวันหมดอายุหรือชั่วโมง PT ให้เช็กอินด้วยเบอร์โทร",
    pick: "วันนี้มาเล่นอะไร กดเพื่อเช็กอิน",
    working: "กำลังเช็กอิน...",
    notYou: "เปลี่ยนชื่อหรือเบอร์โทร",
    activity: { weights: "เวท", cardio: "คาร์ดิโอ", class: "เข้าคลาส" } as Record<VisitActivity, string>,
    reason: {
      bad_link: "QR นี้ใช้ไม่ได้แล้ว กรุณาสแกนป้ายที่หน้าเคาน์เตอร์อีกครั้ง",
      bad_phone: "กรอกเบอร์โทรให้ครบ 10 หลัก",
      bad_name: "กรุณากรอกชื่อที่ลงทะเบียนไว้หรือเบอร์โทร",
      name_help: "เช็กอินด้วยชื่อนี้ไม่ได้ กรุณาตรวจชื่อให้ครบ ลองใช้เบอร์โทร หรือแจ้งพนักงานที่เคาน์เตอร์",
      not_found: "ไม่พบเบอร์นี้ ลองกรอกชื่อสมาชิกแทน หรือติดต่อเคาน์เตอร์",
      ask_staff: "เบอร์นี้ตรงกับสมาชิกมากกว่าหนึ่งคน กรุณาเช็กอินที่เคาน์เตอร์",
      slow_down: "ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่ หรือเช็กอินที่เคาน์เตอร์",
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
    hint: "Fill in one field only",
    memberName: "Member name",
    nameHint: "Full name as registered",
    or: "or",
    phone: "Phone number",
    phoneHint: "Registered phone number",
    privateReceipt: "To see your membership expiry and PT hours, check in with your phone number.",
    pick: "What are you training today? Tap to check in",
    working: "Checking in...",
    notYou: "Use another name or phone number",
    activity: { weights: "Weights", cardio: "Cardio", class: "Class" } as Record<VisitActivity, string>,
    reason: {
      bad_link: "This QR code no longer works. Please scan the sign at the front desk again.",
      bad_phone: "Please enter the full phone number.",
      bad_name: "Enter your registered name or phone number.",
      name_help: "Unable to check in with this name. Check the spelling, use your phone number or ask at the front desk.",
      not_found: "Number not found. Try your registered name or ask at the front desk.",
      ask_staff: "This number matches more than one member. Please check in at the front desk.",
      slow_down: "Too many attempts. Please wait a moment or check in at the front desk.",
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
        {result.byName ? (
          <p className="mt-3 mb-0 text-sm text-text-lo">{t.privateReceipt}</p>
        ) : (
          <>
            <p className="mt-1.5 mb-0 text-[15px] text-text-lo">
              {t.entered(result.name, formatTimeTh(result.checked_in_at))}
              {result.activity ? ` · ${t.activity[result.activity]}` : ""}
            </p>
            <Balances lang={lang} t={t} expiresOn={result.expires_on} daysLeft={result.days_left} ptTotal={result.pt_total} ptRemaining={result.pt_remaining} />
          </>
        )}
      </div>
      {!result.byName && <>
        <p className="mt-3 mb-0 text-center text-[12.5px] text-text-faint">{t.next}</p>
        <PromotionCards promotions={result.promotions} t={t} />
      </>}
    </div>
  );
}

// How this device checked in last time (the phone number), so a returning
// member only has to tap what they came to do. Kept in this browser only.
const SAVED_KEY = "s365-checkin";
const LANG_KEY = "s365-lang";
type Saved = { phone: string; name: string };

function readSaved(): Saved | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "null");
    if (!saved || typeof saved.name !== "string") return null;
    // Only remember a successful phone check-in.
    if (typeof saved.phone === "string" && saved.phone) return { phone: saved.phone, name: saved.name };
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
  const [entry, setEntry] = useState<{ method: "name" | "phone"; value: string }>({ method: "name", value: "" });
  const [edited, setEdited] = useState(false);
  function edit(method: "name" | "phone", value: string) {
    setEntry({ method, value });
    setEdited(true);
  }
  const [lang, setLang] = useState<Lang>(readLang);
  const t = T[lang];
  const [result, formAction, pending] = useActionState(async (prev: CheckinResult | null, formData: FormData) => {
    setEdited(false);
    const res = await selfCheckin(prev, formData);
    if (res.ok) {
      if (!res.byName) store(SAVED_KEY, JSON.stringify({ phone: String(formData.get("identifier") || "").trim(), name: res.name }));
    } else if (res.reason === "not_found" || res.reason === "ask_staff" || res.reason === "bad_phone") {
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

  const field = "mt-1 block w-full rounded-xl border border-border bg-panel-raised px-3 py-3 font-body text-[17px] text-text-hi outline-none placeholder:text-[15px] placeholder:text-text-lo focus:border-volt";

  return (
    <div className="w-full max-w-[400px]">
      {langSwitch}
      <form action={formAction} className="rounded-2xl border border-border bg-panel p-5 sm:p-7">
        <div className="font-heading text-[32px] leading-none tracking-wide text-text-hi">S365</div>
        <div className="mt-[3px] font-body text-[11px] font-semibold tracking-[0.3em] text-volt">FITNESS</div>
        <h1 className="m-0 mt-5 font-body text-[19px] font-semibold text-text-hi">{token && saved ? t.hello(saved.name) : t.title}</h1>

        {token ? (
          <>
            <input type="hidden" name="k" value={token} />
            {/* Keep a single identifier. Typing in either field replaces the other. */}
            <input type="hidden" name="identifier" value={saved?.phone ?? entry.value} />
            {!saved && (
              <fieldset className="mt-2 min-w-0 border-0 p-0">
                <legend className="mb-3 p-0 text-[14px] text-volt">{t.hint}</legend>
                <label className="block text-[15px] text-text-hi">
                  {t.memberName}
                  <input type="text" autoComplete="off" spellCheck={false} autoCorrect="off"
                    placeholder={t.nameHint} maxLength={120} className={field}
                    value={entry.method === "name" ? entry.value : ""}
                    onChange={e => edit("name", e.target.value)} readOnly={pending} />
                </label>
                <div className="my-2 flex items-center gap-3 text-[13px] text-text-lo">
                  <span className="h-px flex-1 bg-border" />{t.or}<span className="h-px flex-1 bg-border" />
                </div>
                <label className="block text-[15px] text-text-hi">
                  {t.phone}
                  <input type="tel" inputMode="tel" autoComplete="tel"
                    placeholder={t.phoneHint} maxLength={40} className={field}
                    value={entry.method === "phone" ? entry.value : ""}
                    onChange={e => edit("phone", e.target.value)} readOnly={pending} />
                </label>
              </fieldset>
            )}
            {!edited && !pending && result && !result.ok && <div role="alert" className="mt-3 text-[13.5px] leading-relaxed text-coral">{t.reason[result.reason] ?? t.reason.error}</div>}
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
                    disabled={pending || (!saved && !entry.value.trim())}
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
                disabled={pending}
                onClick={() => {
                  store(SAVED_KEY, null);
                  setSaved(null);
                  edit("name", "");
                }}
                className="mt-4 block w-full cursor-pointer border-none bg-transparent py-2 text-center font-body text-[15px] text-volt underline"
              >
                {t.notYou}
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
