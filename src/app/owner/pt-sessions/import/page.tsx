import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/session";
import { ImportHistory } from "./ImportHistory";

export const metadata = { title: "นำเข้าประวัติ PT | S365 Fitness" };

export default async function ImportPtHistoryPage() {
  await requireRole("owner");
  return (
    <div className="max-w-2xl p-4 sm:p-7">
      <Link href="/owner/pt-sessions" className="mb-3 inline-flex items-center gap-1.5 text-[12.5px] text-text-lo no-underline hover:text-text-hi">
        <ArrowLeft size={13} /> เซสชัน PT
      </Link>
      <h1 className="m-0 font-heading text-2xl font-bold text-text-hi">นำเข้าประวัติ PT จากระบบเดิม</h1>
      <p className="mt-1.5 mb-5 text-[13.5px] leading-relaxed text-text-lo">
        เลือกไฟล์ที่ได้รับ แล้วรอจนครบ ระบบไม่ตัดชั่วโมงของลูกค้า เพราะชั่วโมงคงเหลือย้ายมาจากระบบเดิมแล้ว นำเข้าซ้ำได้ รายการเดิมจะถูกอัปเดต ไม่เพิ่มซ้ำ
      </p>
      <ImportHistory />
    </div>
  );
}
