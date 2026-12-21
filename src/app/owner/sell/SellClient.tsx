"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Camera, CircleCheck, Paperclip, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { recordSale, type SaleResult } from "@/lib/actions/purchases";
import { expiryLabel, formatDateTh, membershipEnd, suggestedStart, todayBangkok } from "@/lib/dates";
import { formatBaht } from "@/lib/format";
import { PAYMENT_LABEL, SALE_GOODS, membershipSaleName, packageTerms } from "@/lib/labels";
import { uploadPaymentProof } from "@/lib/payment-proof";
import type { Package, Profile } from "@/types/database";

export type Customer = {
  id: string;
  name: string;
  phone: string | null;
  membership_expires_on: string | null;
  pt_remaining: number;
  pt_trainer_id: string | null;
  legacy_code?: string | null;
};
type TeamMember = Pick<Profile, "id" | "full_name" | "role">;
const MAX_DOCUMENTS = 12;

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-1.5 block text-[12.5px] text-text-lo">{label}</span>
      {children}
    </label>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-4 rounded-xl border border-border bg-panel p-[18px]">
      <h2 className="m-0 mb-3 flex items-center gap-2 font-heading text-[15px] text-text-hi">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-volt font-body text-[12.5px] font-bold text-volt-ink">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

// A value the seller can see but not change (package-only selling).
const lockedBox = "rounded-lg border border-border bg-panel-raised px-3 py-2 text-[13.5px] text-text-hi";

const toggleClass = (active: boolean) =>
  `cursor-pointer rounded-lg border px-3.5 py-2 font-body text-[13.5px] font-semibold ${
    active ? "border-volt bg-volt/10 text-volt" : "border-border bg-transparent text-text-lo hover:text-text-hi"
  }`;

// Two ways to add a photo. On a phone the first button opens the camera
// straight away (for a contract or a card receipt on the counter); the second
// picks an existing picture, such as a transfer slip saved from a banking app.
// A computer has no camera to open, so it shows only the second.
function PhotoButtons({
  uploading,
  onFiles,
  multiple,
  shootLabel,
  pickLabel,
}: {
  uploading?: boolean;
  onFiles: (files: FileList | null) => void;
  multiple?: boolean;
  shootLabel: string;
  pickLabel: string;
}) {
  const button = "cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2.5 font-body text-[13.5px] font-semibold";
  const input = (extra: { capture?: "environment"; multiple?: boolean }) => (
    <input
      type="file"
      accept="image/*"
      className="sr-only"
      disabled={uploading}
      {...extra}
      onChange={(e) => {
        onFiles(e.target.files);
        e.target.value = "";
      }}
    />
  );
  return (
    <div className="flex flex-wrap gap-2">
      <label className={`hidden border border-volt bg-volt text-volt-ink [@media(pointer:coarse)]:inline-flex ${button}`}>
        <Camera size={15} /> {uploading ? "กำลังแนบ..." : shootLabel}
        {input({ capture: "environment" })}
      </label>
      <label className={`inline-flex border border-dashed border-border-strong text-text-hi hover:bg-white/5 ${button}`}>
        <Paperclip size={14} /> {uploading ? "กำลังแนบ..." : pickLabel}
        {input({ multiple })}
      </label>
    </div>
  );
}

function SaleForm({
  customers,
  packages,
  team,
  currentUserId,
  branchId,
  sellerLocked,
  packageOnly,
  ptPackages = [],
  nextCode,
  onDone,
}: {
  customers: Customer[];
  packages: Package[];
  team: TeamMember[];
  currentUserId: string;
  branchId: string;
  sellerLocked?: boolean;
  packageOnly?: boolean;
  ptPackages?: Package[];
  nextCode?: string;
  onDone: (result: SaleResult) => void;
}) {
  const [isNew, setIsNew] = useState(false);
  const [query, setQuery] = useState("");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [sellMembership, setSellMembership] = useState(false);
  const [sellPt, setSellPt] = useState(false);
  // Goods from the counter that are part of this sale, and what was paid for each.
  const [sellGoods, setSellGoods] = useState<string[]>([]);
  const [goodsAmount, setGoodsAmount] = useState<Record<string, string>>({});
  const [packageId, setPackageId] = useState("");
  const [startsOn, setStartsOn] = useState(todayBangkok());
  const [endsTyped, setEndsTyped] = useState("");
  const [membershipAmount, setMembershipAmount] = useState("");
  // Months and days typed by hand ("custom" package), and anything given free on top.
  const [customMonths, setCustomMonths] = useState("");
  const [customDays, setCustomDays] = useState("");
  const [extraMonths, setExtraMonths] = useState("");
  const [extraDays, setExtraDays] = useState("");
  const [hours, setHours] = useState("");
  const [bonus, setBonus] = useState("");
  const [perHour, setPerHour] = useState("");
  const [ptTyped, setPtTyped] = useState("");
  const [ptPackageId, setPtPackageId] = useState("");
  const [seller2, setSeller2] = useState("");
  const [share2Typed, setShare2Typed] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [proof, setProof] = useState<{ path: string; name: string } | null>(null);
  const [proofState, setProofState] = useState<{ uploading?: boolean; error?: string }>({});

  const attach = async (file: File | undefined) => {
    if (!file) return;
    setProofState({ uploading: true });
    try {
      setProof({ path: await uploadPaymentProof(branchId, file), name: file.name });
      setProofState({});
    } catch (e) {
      setProof(null);
      setProofState({ error: e instanceof Error ? e.message : "แนบไฟล์ไม่สำเร็จ" });
    }
  };

  // Contract and other papers: several photos, sent one after another.
  const [documents, setDocuments] = useState<{ path: string; name: string }[]>([]);
  const [documentState, setDocumentState] = useState<{ uploading?: boolean; error?: string }>({});
  const attachDocuments = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setDocumentState({ uploading: true });
    try {
      for (const file of Array.from(files).slice(0, MAX_DOCUMENTS - documents.length)) {
        const path = await uploadPaymentProof(branchId, file);
        setDocuments((list) => [...list, { path, name: file.name }]);
      }
      setDocumentState({});
    } catch (e) {
      setDocumentState({ error: e instanceof Error ? e.message : "แนบไฟล์ไม่สำเร็จ" });
    }
  };

  const text = query.trim().toLowerCase();
  const digits = text.replace(/\D/g, "");
  const matches =
    text.length < 2
      ? []
      : customers
          .filter((c) => c.name.toLowerCase().includes(text) || (c.legacy_code ?? "").toLowerCase() === text || (digits.length >= 3 && (c.phone ?? "").replace(/\D/g, "").includes(digits)))
          .slice(0, 8);

  const pkg = packages.find((p) => p.id === packageId);
  const isCustom = packageId === "custom";
  const n = (v: string) => Math.max(0, Math.floor(Number(v) || 0));
  const baseMonths = isCustom ? n(customMonths) : pkg ? pkg.months + pkg.bonus_months : 0;
  const baseDays = isCustom ? n(customDays) : pkg ? pkg.bonus_days : 0;
  const hasLength = baseMonths + baseDays > 0;
  const endsOn = endsTyped || (hasLength && startsOn ? membershipEnd(startsOn, baseMonths, n(extraMonths), baseDays + n(extraDays)) : "");
  const membershipLabel = isCustom ? membershipSaleName(null, n(customMonths), n(customDays), n(extraMonths), n(extraDays)) : pkg ? membershipSaleName(pkg.name, 0, 0, n(extraMonths), n(extraDays)) : "";
  // Package-only sellers (trainers): PT hours and price come from a PT package.
  const ptPkg = ptPackages.find((p) => p.id === ptPackageId);
  // Trainers pick a PT package when the owner has made one; until then they type hours and price.
  const ptLocked = Boolean(packageOnly) && ptPackages.length > 0;
  const h = ptLocked ? (ptPkg?.sessions ?? 0) : Math.max(0, Math.floor(Number(hours) || 0));
  const free = ptLocked ? (ptPkg?.bonus_sessions ?? 0) : Math.max(0, Math.floor(Number(bonus) || 0));
  const ptAmount = ptLocked ? (ptPkg ? String(Number(ptPkg.price)) : "") : ptTyped || (h > 0 && Number(perHour) > 0 ? String(Math.round(h * Number(perHour))) : "");
  const goodsTotal = sellGoods.reduce((sum, id) => sum + (Number(goodsAmount[id]) || 0), 0);
  const total = (sellMembership ? Number(membershipAmount) || 0 : 0) + (sellPt ? Number(ptAmount) || 0 : 0) + goodsTotal;
  const nothingPicked = !sellMembership && !sellPt && sellGoods.length === 0;
  const trainers = team.filter((t) => t.role === "trainer");
  // Shared sale: the second seller's part starts at half and can be changed.
  const share2 = share2Typed || (seller2 && total > 0 ? String(Math.round(total / 2)) : "");
  const share1 = Math.max(0, total - (Number(share2) || 0));

  const pick = (c: Customer) => {
    setCustomer(c);
    setQuery("");
    setStartsOn(suggestedStart(c.membership_expires_on));
    setEndsTyped("");
  };

  return (
    <form
      // Submitted by hand rather than through `action`, which would put every
      // untouched field back to its default after an error (seller, trainer, date).
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(async () => {
          const res = await recordSale(formData);
          if (res.success) onDone(res);
          else setError(res.error ?? "บันทึกไม่สำเร็จ");
        });
      }}
    >
      <Step n={1} title="ลูกค้า">
        <div className="mb-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={!isNew} onClick={() => setIsNew(false)} className={toggleClass(!isNew)}>
            ลูกค้าเดิม
          </button>
          <button
            type="button"
            aria-pressed={isNew}
            onClick={() => {
              setIsNew(true);
              setCustomer(null);
              setStartsOn(todayBangkok());
              setEndsTyped("");
            }}
            className={toggleClass(isNew)}
          >
            ลูกค้าใหม่
          </button>
        </div>

        {isNew ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[0.7fr_1.4fr_1fr]">
            <Field label="รหัสลูกค้า (ระบบใส่เลขถัดไปให้ แก้ได้)">
              <Input name="new_code" defaultValue={nextCode ?? ""} placeholder="เช่น SM1500" autoCapitalize="characters" spellCheck={false} maxLength={30} />
            </Field>
            <Field label="ชื่อ-นามสกุล">
              <Input name="new_name" required />
            </Field>
            <Field label="เบอร์โทร (ใช้ตอนสแกนเช็กอิน)">
              <Input name="new_phone" type="tel" inputMode="numeric" placeholder="08xxxxxxxx" />
            </Field>
          </div>
        ) : customer ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-panel-raised px-3.5 py-3">
            <input type="hidden" name="member_id" value={customer.id} />
            <div>
              <div className="text-[14.5px] font-semibold text-text-hi">{customer.name}</div>
              <div className="text-xs text-text-lo">
                {customer.legacy_code ? `รหัส ${customer.legacy_code} · ` : ""}
                {customer.phone ?? "ไม่มีเบอร์โทร"} · {expiryLabel(customer.membership_expires_on)} · PT เหลือ {customer.pt_remaining} ชั่วโมง
              </div>
            </div>
            <button type="button" onClick={() => setCustomer(null)} className="cursor-pointer border-none bg-transparent p-0 text-[12.5px] text-volt underline">
              เปลี่ยนลูกค้า
            </button>
          </div>
        ) : (
          <div className="relative max-w-md">
            <Search size={15} className="absolute top-2.5 left-2.5 text-text-faint" />
            <Input placeholder="พิมพ์ชื่อ เบอร์โทร หรือรหัสลูกค้า" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" aria-label="ค้นหาลูกค้า" />
            {text.length >= 2 && (
              <div className="mt-1.5 overflow-hidden rounded-[10px] border border-border-strong bg-panel-raised">
                {matches.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => pick(c)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 border-x-0 border-t border-b-0 border-border bg-transparent px-3.5 py-2.5 text-left text-sm text-text-hi first:border-t-0 hover:text-volt"
                  >
                    <span>
                      {c.name}
                      {c.legacy_code && <span className="ml-2 text-[12px] text-text-faint">{c.legacy_code}</span>}
                    </span>
                    <span className="text-[12.5px] text-text-faint">{c.phone ?? "ไม่มีเบอร์โทร"}</span>
                  </button>
                ))}
                {matches.length === 0 && <div className="px-3.5 py-2.5 text-[13px] text-text-faint">ไม่พบลูกค้า กดปุ่ม ลูกค้าใหม่ เพื่อเพิ่ม</div>}
              </div>
            )}
          </div>
        )}
      </Step>

      <Step n={2} title="ขายอะไร (เลือกได้หลายอย่าง)">
        <div className="mb-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={sellMembership} onClick={() => setSellMembership((v) => !v)} className={toggleClass(sellMembership)}>
            สมาชิกรายเดือน
          </button>
          <button type="button" aria-pressed={sellPt} onClick={() => setSellPt((v) => !v)} className={toggleClass(sellPt)}>
            PT เทรนเนอร์ (ขายเป็นชั่วโมง)
          </button>
          {SALE_GOODS.map((item) => {
            const picked = sellGoods.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={picked}
                onClick={() => setSellGoods((list) => (picked ? list.filter((id) => id !== item.id) : [...list, item.id]))}
                className={toggleClass(picked)}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3">
          {sellMembership && (
            <div className="rounded-lg border border-border p-3.5">
              <div className="mb-2.5 text-[13px] font-semibold text-text-hi">สมาชิกรายเดือน</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="แพ็กเกจ" className="col-span-2">
                  <Select
                    name="package_id"
                    value={packageId}
                    onChange={(e) => {
                      const next = packages.find((p) => p.id === e.target.value);
                      setPackageId(e.target.value);
                      if (e.target.value !== "custom") setMembershipAmount(next ? String(Number(next.price)) : "");
                      setEndsTyped("");
                    }}
                    required
                  >
                    <option value="">เลือกแพ็กเกจ</option>
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({packageTerms(p)})
                      </option>
                    ))}
                    {!packageOnly && <option value="custom">กำหนดเอง (ใส่จำนวนเดือนและวันเอง)</option>}
                  </Select>
                </Field>
                <Field label="วันเริ่ม" className="col-span-2 min-w-0 sm:col-span-1">
                  <Input
                    name="starts_on"
                    type="date"
                    className="min-h-11 min-w-0 max-w-full cursor-pointer [color-scheme:dark] focus:border-volt"
                    value={startsOn}
                    onClick={(e) => {
                      // Open from the whole field on browsers with a separate calendar icon.
                      try { e.currentTarget.showPicker?.(); } catch { /* Native input still works. */ }
                    }}
                    onChange={(e) => {
                      setStartsOn(e.target.value);
                      setEndsTyped("");
                    }}
                    required
                  />
                </Field>
                {packageOnly ? (
                  <Field label="วันหมดอายุ (คำนวณอัตโนมัติ)" className="col-span-2 sm:col-span-1">
                    <div className={lockedBox} aria-live="polite">{endsOn ? formatDateTh(endsOn) : "-"}</div>
                  </Field>
                ) : (
                  <Field label="วันหมดอายุ (แก้ได้)" className="col-span-2 min-w-0 sm:col-span-1">
                    <Input name="ends_on" type="date" className="min-h-11 min-w-0 max-w-full [color-scheme:dark]" value={endsOn} onChange={(e) => setEndsTyped(e.target.value)} required />
                  </Field>
                )}
                {isCustom && (
                  <>
                    <Field label="จำนวนเดือนที่ซื้อ">
                      <Input name="custom_months" type="number" min={0} max={60} step="1" inputMode="numeric" value={customMonths} onChange={(e) => { setCustomMonths(e.target.value); setEndsTyped(""); }} placeholder="0" />
                    </Field>
                    <Field label="จำนวนวันที่ซื้อ">
                      <Input name="custom_days" type="number" min={0} max={365} step="1" inputMode="numeric" value={customDays} onChange={(e) => { setCustomDays(e.target.value); setEndsTyped(""); }} placeholder="0" />
                    </Field>
                  </>
                )}
                <Field label={packageOnly ? "ราคาแพ็กเกจ (บาท)" : "ยอดชำระค่าสมาชิก (บาท)"} className="col-span-2">
                  {packageOnly ? (
                    <div className={lockedBox}>{pkg ? formatBaht(Number(pkg.price)) : "-"}</div>
                  ) : (
                    <Input name="membership_amount" type="number" min={0} step="1" inputMode="numeric" value={membershipAmount} onChange={(e) => setMembershipAmount(e.target.value)} required />
                  )}
                </Field>
              </div>
              {packageOnly && <p className="mt-2.5 mb-0 text-[12.5px] text-text-faint">ราคาและระยะเวลาเป็นไปตามแพ็กเกจที่เจ้าของตั้งไว้ ถ้าลูกค้าขอส่วนลดหรือของแถม ให้เคาน์เตอร์หรือเจ้าของเป็นคนบันทึก</p>}
              {startsOn && startsOn > suggestedStart(customer?.membership_expires_on) && (
                <p className="mt-2.5 mb-0 text-[13px] text-amber">แพ็กเกจนี้เริ่มในอนาคต ระบบสแกนตรวจจากวันหมดอายุ ลูกค้าอาจเช็กอินได้ก่อนวันเริ่ม</p>
              )}
              {startsOn && customer?.membership_expires_on && startsOn <= customer.membership_expires_on && (
                <p className="mt-2.5 mb-0 text-[13px] text-amber">วันเริ่มซ้อนกับแพ็กเกจเดิมที่หมดอายุ {formatDateTh(customer.membership_expires_on)}</p>
              )}

              {/* Given free on top of the package; it moves the end date and costs nothing. */}
              {!packageOnly && (
              <div className="mt-3 rounded-lg border border-dashed border-volt/50 bg-volt/5 p-3">
                <div className="mb-2 text-[12.5px] font-semibold text-volt">แถมเพิ่มนอกแพ็กเกจ (ไม่คิดเงิน)</div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Field label="แถมเดือน">
                    <Input name="extra_months" type="number" min={0} max={24} step="1" inputMode="numeric" value={extraMonths} onChange={(e) => { setExtraMonths(e.target.value); setEndsTyped(""); }} placeholder="0" />
                  </Field>
                  <Field label="แถมวัน">
                    <Input name="extra_days" type="number" min={0} max={365} step="1" inputMode="numeric" value={extraDays} onChange={(e) => { setExtraDays(e.target.value); setEndsTyped(""); }} placeholder="0" />
                  </Field>
                </div>
              </div>
              )}
              {membershipLabel && endsOn && (
                <div className="mt-2.5 text-[12.5px] text-text-lo">
                  <span className="text-text-hi">{membershipLabel}</span> เริ่ม <span className="text-text-hi">{formatDateTh(startsOn)}</span> ถึง <span className="text-text-hi">{formatDateTh(endsOn)}</span>
                </div>
              )}
              {packages.length === 0 && packageOnly && <p className="mt-2 mb-0 text-[12.5px] text-amber">ยังไม่มีแพ็กเกจสมาชิกที่เปิดขาย แจ้งเจ้าของสร้างที่เมนูแพ็กเกจ</p>}
              {packages.length === 0 && !packageOnly && (
                <p className="mt-2 mb-0 text-[12.5px] text-text-faint">
                  ยังไม่มีแพ็กเกจสำเร็จรูป ใช้ตัวเลือก กำหนดเอง ได้ หรือเจ้าของสร้างแพ็กเกจที่เมนู{" "}
                  <Link href="/owner/packages" className="text-volt">
                    แพ็กเกจ
                  </Link>
                </p>
              )}
            </div>
          )}

          {sellPt && (
            <div className="rounded-lg border border-border p-3.5">
              <div className="mb-2.5 text-[13px] font-semibold text-text-hi">PT เทรนเนอร์</div>
              {ptLocked ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Field label="แพ็กเกจ PT" className="col-span-2">
                    <Select name="pt_package_id" value={ptPackageId} onChange={(e) => setPtPackageId(e.target.value)} required>
                      <option value="">เลือกแพ็กเกจ PT</option>
                      {ptPackages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({packageTerms(p)})
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="ราคาแพ็กเกจ (บาท)">
                    <div className={lockedBox}>{ptPkg ? formatBaht(Number(ptPkg.price)) : "-"}</div>
                  </Field>
                  <Field label="เทรนเนอร์ที่เทรนให้">
                    <div className={lockedBox}>{team.find((t) => t.id === currentUserId)?.full_name ?? "ฉัน"}</div>
                  </Field>
                </div>
              ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="ชั่วโมงที่ซื้อ">
                  <Input name="pt_hours" type="number" min={1} step="1" inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value)} required />
                </Field>
                <Field label="ชั่วโมงแถม (ฟรี)">
                  <Input name="pt_bonus" type="number" min={0} step="1" inputMode="numeric" value={bonus} onChange={(e) => setBonus(e.target.value)} placeholder="0" />
                </Field>
                <Field label="ราคาต่อชั่วโมง (บาท)">
                  <Input
                    type="number"
                    min={0}
                    step="1"
                    inputMode="numeric"
                    value={perHour}
                    onChange={(e) => {
                      setPerHour(e.target.value);
                      setPtTyped("");
                    }}
                    placeholder="ไม่บังคับ"
                  />
                </Field>
                <Field label="ยอดชำระค่า PT (บาท)">
                  <Input name="pt_amount" type="number" min={packageOnly ? 1 : 0} step="1" inputMode="numeric" value={ptAmount} onChange={(e) => setPtTyped(e.target.value)} required />
                </Field>
                <Field label="เทรนเนอร์ที่เทรนให้" className="col-span-2">
                  {packageOnly ? (
                    <div className={lockedBox}>{team.find((t) => t.id === currentUserId)?.full_name ?? "ฉัน"}</div>
                  ) : (
                  <Select name="pt_trainer_id" key={customer?.id ?? "new"} defaultValue={customer?.pt_trainer_id ?? (sellerLocked ? currentUserId : "")} required>
                    <option value="">เลือกเทรนเนอร์</option>
                    {trainers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name}
                      </option>
                    ))}
                  </Select>
                  )}
                </Field>
              </div>
              )}
              {packageOnly && ptPackages.length === 0 && <p className="mt-2.5 mb-0 text-[12.5px] text-text-faint">ใส่ชั่วโมงและยอดชำระตามที่ตกลงกับลูกค้า (ยอดต้องมากกว่า 0) ถ้าเจ้าของสร้างแพ็กเกจ PT ไว้ที่เมนูแพ็กเกจ หน้านี้จะเปลี่ยนเป็นเลือกจากแพ็กเกจแทน</p>}
              {!packageOnly && trainers.length === 0 && (
                <p className="mt-2.5 mb-0 text-[12.5px] text-amber">
                  ยังไม่มีบัญชีเทรนเนอร์ให้เลือก เจ้าของสร้างได้ที่เมนู{" "}
                  <Link href="/owner/team" className="text-volt">
                    ทีมงาน
                  </Link>
                </p>
              )}
              {h > 0 && (
                <p className="mt-2.5 mb-0 text-[12.5px] text-text-lo">
                  ลูกค้าจะได้ {h + free} ชั่วโมง ({h} ซื้อ{free ? ` + ${free} แถม` : ""})
                  {Number(ptAmount) > 0 ? ` · เฉลี่ยชั่วโมงละ ${formatBaht(Math.round(Number(ptAmount) / (h + free)))}` : ""}
                </p>
              )}
            </div>
          )}

          {/* Goods have no list price: the seller types what was paid. */}
          {SALE_GOODS.filter((item) => sellGoods.includes(item.id)).map((item) => (
            <div key={item.id} className="rounded-lg border border-border p-3.5">
              <div className="mb-2.5 text-[13px] font-semibold text-text-hi">{item.label}</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label={item.detailLabel} className="col-span-2">
                  <Input name={`${item.id}_detail`} placeholder={item.detailHint} maxLength={80} />
                </Field>
                <Field label="จำนวน (ชิ้น)">
                  <Input name={`${item.id}_quantity`} type="number" min={1} max={999} step="1" inputMode="numeric" defaultValue={1} required />
                </Field>
                <Field label="ยอดชำระรวม (บาท)">
                  <Input
                    name={`${item.id}_amount`}
                    type="number"
                    min={0}
                    step="1"
                    inputMode="numeric"
                    value={goodsAmount[item.id] ?? ""}
                    onChange={(e) => setGoodsAmount((amounts) => ({ ...amounts, [item.id]: e.target.value }))}
                    required
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>

        {nothingPicked && <p className="m-0 text-[13px] text-text-faint">กดเลือกอย่างน้อยหนึ่งอย่าง</p>}
      </Step>

      <Step n={3} title="การชำระและผู้ขาย">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {sellerLocked ? (
            <Field label="ผู้ขาย">
              <div className="rounded-lg border border-border bg-panel-raised px-3 py-2 text-[13.5px] text-text-hi">
                {team.find((t) => t.id === currentUserId)?.full_name ?? "ฉัน"}
              </div>
            </Field>
          ) : (
            <Field label="ผู้ขาย (ใช้คิดค่าคอม)">
              <Select name="sold_by" defaultValue={currentUserId} required>
                <option value="">เลือกผู้ขาย</option>
                {team.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="วิธีชำระ">
            <Select name="payment_method" defaultValue="transfer">
              {Object.entries(PAYMENT_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="วันที่ซื้อ">
            {packageOnly ? <div className={lockedBox}>{formatDateTh(todayBangkok())}</div> : <Input name="purchased_on" type="date" defaultValue={todayBangkok()} required />}
          </Field>
          <Field label="หมายเหตุ (ไม่บังคับ)" className="col-span-2 sm:col-span-1">
            <Input name="note" placeholder="เช่น โปรพิเศษ" />
          </Field>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="ผู้ขายคนที่ 2 (ถ้าแบ่งค่าคอม)">
            <Select name="sold_by_2" value={seller2} onChange={(e) => setSeller2(e.target.value)}>
              <option value="">ขายคนเดียว</option>
              {team.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </Select>
          </Field>
          {seller2 && (
            <>
              <Field label="ยอดของผู้ขายคนที่ 2 (บาท)">
                <Input name="sold_by_2_amount" type="number" min={1} step="1" inputMode="numeric" value={share2} onChange={(e) => setShare2Typed(e.target.value)} required />
              </Field>
              <Field label="ยอดของผู้ขายคนที่ 1 (บาท)" className="col-span-2">
                <div className="rounded-lg border border-border bg-panel-raised px-3 py-2 text-[13.5px] text-text-hi tabular-nums">
                  {share1.toLocaleString("th-TH")} <span className="text-text-faint">จากยอดรวม {total.toLocaleString("th-TH")} บาท</span>
                </div>
              </Field>
            </>
          )}
        </div>

        <div className="mt-4">
          <div className="mb-1.5 text-[12.5px] text-text-lo">หลักฐานการชำระเงิน (ไม่บังคับ) เช่น สลิปโอนเงิน หรือใบเสร็จบัตร</div>
          <input type="hidden" name="proof_path" value={proof?.path ?? ""} />
          {proof ? (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-mint bg-panel-raised px-3.5 py-2.5 text-[13px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-mint">
                <Paperclip size={13} className="flex-shrink-0" /> <span className="truncate">แนบแล้ว: {proof.name}</span>
              </span>
              <button type="button" onClick={() => setProof(null)} className="cursor-pointer border-none bg-transparent p-0 text-[12.5px] text-text-lo underline hover:text-coral">
                เอาออก
              </button>
            </div>
          ) : (
            <PhotoButtons uploading={proofState.uploading} onFiles={(files) => void attach(files?.[0])} shootLabel="ถ่ายรูปสลิป" pickLabel="แนบรูปภาพ" />
          )}
          {proofState.error && <div className="mt-1.5 text-[12.5px] text-coral">แนบไฟล์ไม่สำเร็จ: {proofState.error}</div>}
        </div>

        <div className="mt-4">
          <div className="mb-1.5 text-[12.5px] text-text-lo">สัญญาที่ลูกค้าเซ็น และเอกสารอื่น (ไม่บังคับ แนบได้หลายรูป)</div>
          {documents.map((doc, i) => (
            <div key={doc.path} className="mb-1.5 flex flex-wrap items-center gap-3 rounded-lg border border-mint bg-panel-raised px-3.5 py-2 text-[13px]">
              <input type="hidden" name="document_paths" value={doc.path} />
              <span className="inline-flex min-w-0 items-center gap-1.5 text-mint">
                <Paperclip size={13} className="flex-shrink-0" />{" "}
                <span className="truncate">
                  รูปที่ {i + 1}: {doc.name}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setDocuments((list) => list.filter((d) => d.path !== doc.path))}
                className="cursor-pointer border-none bg-transparent p-0 text-[12.5px] text-text-lo underline hover:text-coral"
              >
                เอาออก
              </button>
            </div>
          ))}
          {documents.length < MAX_DOCUMENTS && (
            <PhotoButtons
              uploading={documentState.uploading}
              onFiles={(files) => void attachDocuments(files)}
              multiple
              shootLabel={documents.length ? "ถ่ายเพิ่ม" : "ถ่ายรูปสัญญา"}
              pickLabel={documents.length ? "แนบรูปเพิ่ม" : "แนบรูปสัญญาหรือเอกสาร"}
            />
          )}
          {documentState.error && <div className="mt-1.5 text-[12.5px] text-coral">แนบไฟล์ไม่สำเร็จ: {documentState.error}</div>}
        </div>
      </Step>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-border bg-base px-4 py-3 sm:mx-0 sm:px-0">
        <Button type="submit" variant="primary" disabled={pending || Boolean(proofState.uploading) || Boolean(documentState.uploading) || nothingPicked || (!isNew && !customer)} className="px-6 py-2.5">
          {pending ? "กำลังบันทึก..." : "บันทึกการขาย"}
        </Button>
        <span className="font-body text-[15px] font-semibold text-text-hi">รวม {formatBaht(total)}</span>
        {error && <span className="text-[12.5px] text-coral">{error}</span>}
      </div>
    </form>
  );
}

export function SellClient({
  customers,
  packages,
  team,
  currentUserId,
  branchId,
  missingTables,
  sellerLocked,
  packageOnly,
  ptPackages,
  nextCode,
}: {
  customers: Customer[];
  packages: Package[];
  team: TeamMember[];
  currentUserId: string;
  branchId: string;
  missingTables: boolean;
  /** A trainer's own page: the sale is always theirs, and they have no member pages to open. */
  sellerLocked?: boolean;
  /** Price, length and PT hours come from the owner's packages and cannot be changed (trainers). */
  packageOnly?: boolean;
  ptPackages?: Package[];
  nextCode?: string;
}) {
  const [done, setDone] = useState<SaleResult | null>(null);
  // A new key gives the next sale an empty form.
  const [round, setRound] = useState(0);

  return (
    <div className="max-w-3xl p-4 sm:p-7">
      <PageHeader title="ขาย" subtitle="หน้าเดียวจบ: เลือกลูกค้า ขายสมาชิก ชั่วโมง PT เวย์โปรตีน หรือเสื้อยิม แล้วบันทึก" />

      {missingTables ? (
        <div className="rounded-xl border border-amber bg-amber-bg p-[18px] text-[13.5px] leading-relaxed text-text-hi">
          ยังใช้หน้านี้ไม่ได้ ต้องเปิด Supabase → SQL Editor แล้วรันไฟล์ <code>supabase/memberships.sql</code> หนึ่งครั้งก่อน
        </div>
      ) : done ? (
        <div className="rounded-xl border border-mint bg-panel p-6 text-center">
          <CircleCheck size={44} className="mx-auto text-mint" strokeWidth={1.8} />
          <h2 className="m-0 mt-3 font-heading text-[22px] text-text-hi">บันทึกการขายแล้ว</h2>
          <p className="mt-1.5 mb-0 text-[15px] text-text-hi">{done.memberName}</p>
          <ul className="m-0 mt-2 list-none p-0 text-[13.5px] text-text-lo">
            {(done.lines ?? []).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button
              variant="primary"
              onClick={() => {
                setDone(null);
                setRound((n) => n + 1);
              }}
            >
              ขายรายการต่อไป
            </Button>
            {done.memberId && !sellerLocked && (
              <Link
                href={`/owner/members/${done.memberId}`}
                className="inline-flex items-center rounded-lg border border-border-strong px-3.5 py-2 font-body text-[13.5px] font-semibold text-text-hi no-underline hover:bg-white/5"
              >
                ดูข้อมูลลูกค้า
              </Link>
            )}
          </div>
        </div>
      ) : (
        <SaleForm key={round} customers={customers} packages={packages} team={team} currentUserId={currentUserId} branchId={branchId} sellerLocked={sellerLocked} packageOnly={packageOnly} ptPackages={ptPackages} nextCode={nextCode} onDone={setDone} />
      )}
    </div>
  );
}
