"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Search, Check, KeyRound, QrCode } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { checkInMember } from "@/lib/actions/checkins";
import { expiryLabel, expiryState, formatTimeTh } from "@/lib/dates";
import { ACTIVITIES, ACTIVITY_LABEL } from "@/lib/labels";
import type { Member, VisitActivity } from "@/types/database";
import { LockerPanel, ZONE_LABEL, type LockerLoan, type Person, type Zone } from "./LockerPanel";

export type CheckinRow = {
  id: string;
  checked_in_at: string;
  activity?: VisitActivity | null;
  member: { id: string; name: string; membership_expires_on?: string | null; pt_total?: number; pt_remaining?: number } | null;
};

// Membership and PT left, in one short line for the desk.
function Left({ expiresOn, ptTotal, ptRemaining }: { expiresOn?: string | null; ptTotal?: number; ptRemaining?: number }) {
  const expiry = expiryState(expiresOn);
  return (
    <span className="ml-2 text-xs">
      <span className={expiry.state === "expired" || expiry.state === "none" ? "text-coral" : expiry.state === "soon" ? "text-amber" : "text-text-lo"}>
        รายเดือน {expiry.state === "none" ? "ไม่มี" : expiryLabel(expiresOn)}
      </span>
      {(ptTotal ?? 0) > 0 && <span className={(ptRemaining ?? 0) <= 2 ? "text-amber" : "text-text-lo"}> · PT เหลือ {ptRemaining} ชม.</span>}
    </span>
  );
}

export type AttemptRow = {
  id: string;
  created_at: string;
  reason: "expired" | "frozen" | "no_package";
  member: { id: string; name: string; membership_expires_on?: string | null } | null;
};

// The desk sees the latest arrivals; the full day and the last 30 days are on the history page.
const RECENT = 15;

const ATTEMPT_LABEL = { expired: "สมาชิกหมดอายุ", frozen: "อยู่ระหว่างพักการใช้", no_package: "ไม่มีแพ็กเกจ" } as const;

export function CheckInClient({
  members,
  checkins,
  attempts,
  lockers,
  loadError,
}: {
  members: Member[];
  checkins: CheckinRow[];
  attempts: AttemptRow[];
  lockers: { loans: LockerLoan[]; counts: Record<Zone, number>; notReady: boolean; isOwner: boolean };
  // Why some of the page's data could not be read, if it could not.
  loadError?: string;
}) {
  const [query, setQuery] = useState("");
  // Why the last counter check-in was not saved (or only partly saved).
  const [checkInError, setCheckInError] = useState("");
  // Who a locker is being lent to; set from a row in today's check-ins.
  const [lockerFor, setLockerFor] = useState<Person | null>(null);
  const lockerOf = new Map(lockers.loans.map((l) => [l.memberId, l]));
  const cameToday: Person[] = [...new Map(checkins.filter((ci) => ci.member).map((ci) => [ci.member!.id, { id: ci.member!.id, name: ci.member!.name }])).values()];
  const [pending, startTransition] = useTransition();

  // No check-out: a visit counts as "in the gym" for 90 minutes, like the public crowd page.
  const [loadedAt] = useState(() => Date.now());
  const inGym = checkins.filter((ci) => loadedAt - new Date(ci.checked_in_at).getTime() < 90 * 60 * 1000);

  const matches =
    query.length > 0
      ? members.filter((m) => m.name.toLowerCase().includes(query.toLowerCase()) || (m.legacy_code ?? "").toLowerCase() === query.trim().toLowerCase())
      : [];

  return (
    <div className="max-w-2xl p-4 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <h1 className="m-0 font-heading text-2xl font-bold text-text-hi">เช็คอิน</h1>
        <Link
          href="/owner/checkin/qr"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong px-3.5 py-2 font-body text-[13.5px] font-semibold text-text-hi no-underline hover:bg-white/5"
        >
          <QrCode size={14} /> ป้าย QR ให้ลูกค้าสแกนเอง
        </Link>
      </div>
      <p className="mt-1.5 mb-5 font-body text-[13.5px] text-text-lo">
        ค้นหาชื่อสมาชิก แล้วกดว่าวันนี้มาเล่นอะไรเพื่อเช็กอินให้
      </p>
      {loadError && (
        <div className="mb-4 rounded-xl border border-coral bg-coral-bg px-4 py-3 text-[13.5px] leading-relaxed text-text-hi">
          โหลดข้อมูลบางส่วนไม่ได้ รายการด้านล่างอาจไม่ครบ ส่งข้อความนี้ให้ผู้ดูแลระบบ: {loadError}
        </div>
      )}

      <div className="relative mb-5">
        <Search size={16} className="absolute top-3.5 left-3 text-text-faint" />
        <Input
          placeholder="พิมพ์ชื่อหรือรหัสสมาชิก..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCheckInError("");
          }}
          disabled={pending}
          className="py-3 pl-9 text-[15px]"
        />
        {checkInError && (
          <div role="alert" className="mt-1.5 rounded-lg border border-coral bg-coral-bg px-3.5 py-2.5 text-[13.5px] text-text-hi">
            {checkInError}
          </div>
        )}
        {matches.length > 0 && (
          <div className="mt-1.5 overflow-hidden rounded-[10px] border border-border-strong bg-panel-raised">
            {matches.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3.5 py-2.5 first:border-t-0">
                <span className="text-sm text-text-hi">
                  {m.name}
                  <Left expiresOn={m.membership_expires_on} ptTotal={m.pt_total} ptRemaining={m.pt_remaining} />
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {ACTIVITIES.map((activity) => (
                    <button
                      key={activity}
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          setCheckInError("");
                          try {
                            const res = await checkInMember(m.id, activity);
                            if (res && "error" in res && res.error) {
                              setCheckInError(`${m.name}: ${res.error}`);
                              return;
                            }
                          } catch (e) {
                            setCheckInError(`${m.name}: เช็กอินไม่สำเร็จ ${e instanceof Error ? e.message : ""}`.trim());
                            return;
                          }
                          setQuery("");
                        })
                      }
                      className="flex cursor-pointer items-center gap-1 rounded-lg border border-volt bg-transparent px-2.5 py-1.5 text-[12.5px] font-semibold text-volt hover:bg-volt/10 disabled:opacity-40"
                    >
                      <Check size={12} /> {ACTIVITY_LABEL[activity]}
                    </button>
                  ))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mb-4 rounded-xl border border-border bg-panel p-[18px]">
        <h3 className="m-0 font-heading text-sm text-text-hi">อยู่ในยิมตอนนี้ (เช็กอินใน 90 นาทีล่าสุด)</h3>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          <div>
            <div className="font-heading text-[26px] leading-none text-text-hi">{inGym.length}</div>
            <div className="mt-1 text-xs text-text-faint">ทั้งหมด</div>
          </div>
          {ACTIVITIES.map((activity) => (
            <div key={activity}>
              <div className="font-heading text-[26px] leading-none text-volt">{inGym.filter((ci) => ci.activity === activity).length}</div>
              <div className="mt-1 text-xs text-text-faint">{ACTIVITY_LABEL[activity]}</div>
            </div>
          ))}
          <div>
            <div className="font-heading text-[26px] leading-none text-text-lo">{inGym.filter((ci) => !ci.activity).length}</div>
            <div className="mt-1 text-xs text-text-faint">ไม่ระบุ</div>
          </div>
        </div>
      </div>

      <LockerPanel
        loans={lockers.loans}
        counts={lockers.counts}
        people={members.map((m) => ({ id: m.id, name: m.name }))}
        recent={cameToday}
        isOwner={lockers.isOwner}
        notReady={lockers.notReady}
        picked={lockerFor}
        onPick={setLockerFor}
      />

      {attempts.length > 0 && (
        <div className="mb-4 rounded-xl border border-coral bg-panel p-[18px]">
          <h3 className="m-0 mb-1 font-heading text-sm text-coral">สแกนแล้วเช็กอินไม่ได้ วันนี้ {attempts.length} ครั้ง</h3>
          <p className="m-0 mb-2 text-xs text-text-faint">ระบบไม่ให้เข้าเอง ถ้าลูกค้าต่ออายุแล้ว พนักงานเช็กอินให้ได้จากช่องค้นหาด้านบน</p>
          {attempts.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 border-t border-border py-2 first:border-t-0">
              <span className="text-[13.5px] text-text-hi">
                {a.member ? (
                  <Link href={`/owner/members/${a.member.id}`} className="text-text-hi no-underline hover:text-volt">
                    {a.member.name}
                  </Link>
                ) : (
                  "-"
                )}
                <span className="ml-2 text-xs text-coral">
                  {ATTEMPT_LABEL[a.reason]}
                  {a.reason === "expired" && a.member?.membership_expires_on ? ` · ${expiryLabel(a.member.membership_expires_on)}` : ""}
                </span>
              </span>
              <span className="whitespace-nowrap text-[12.5px] text-text-faint">{formatTimeTh(a.created_at)} น.</span>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-border bg-panel p-[18px]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 font-heading text-sm text-text-hi">
            เช็คอินวันนี้ {checkins.length} ครั้ง{checkins.length > RECENT ? ` · แสดง ${RECENT} คนล่าสุด` : ""}
          </h3>
          <Link href="/owner/checkin/history" className="text-[13px] font-semibold text-volt">
            ดูทั้งหมด ค้นหา และย้อนหลัง 30 วัน
          </Link>
        </div>
        {checkins.length === 0 && <div className="text-[13px] text-text-faint">ยังไม่มีการเช็คอินวันนี้</div>}
        {checkins.slice(0, RECENT).map((ci) => {
          return (
            <div key={ci.id} className="flex items-center justify-between gap-3 border-t border-border py-2 first:border-t-0">
              <span className="text-[13.5px] text-text-hi">
                {ci.member ? (
                  <Link href={`/owner/members/${ci.member.id}`} className="text-text-hi no-underline hover:text-volt">
                    {ci.member.name}
                  </Link>
                ) : (
                  "-"
                )}
                {ci.member && <Left expiresOn={ci.member.membership_expires_on} ptTotal={ci.member.pt_total} ptRemaining={ci.member.pt_remaining} />}
              </span>
              <span className="flex flex-shrink-0 items-center gap-2.5 whitespace-nowrap text-[12.5px] text-text-faint">
                {ci.member && !lockers.notReady && (lockerOf.has(ci.member.id) ? (
                  <span className="rounded-md bg-volt/15 px-2 py-0.5 font-semibold text-volt">
                    ตู้{ZONE_LABEL[lockerOf.get(ci.member.id)!.zone]} {lockerOf.get(ci.member.id)!.number}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setLockerFor({ id: ci.member!.id, name: ci.member!.name });
                      document.getElementById("lockers")?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border-strong bg-transparent px-2 py-1 text-[12px] font-semibold text-text-hi hover:border-volt"
                  >
                    <KeyRound size={11} /> ยืมล็อกเกอร์
                  </button>
                ))}
                <span>
                  {ci.activity ? `${ACTIVITY_LABEL[ci.activity]} · ` : ""}
                  {formatTimeTh(ci.checked_in_at)} น.
                </span>
              </span>
            </div>
          );
        })}
        {checkins.length > RECENT && (
          <Link href="/owner/checkin/history" className="mt-2 block border-t border-border pt-2.5 text-center text-[13px] text-volt">
            ดูอีก {checkins.length - RECENT} ครั้งของวันนี้
          </Link>
        )}
      </div>
    </div>
  );
}
