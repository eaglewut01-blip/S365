import type { Metadata } from "next";
import { HomePage } from "@/components/site/HomePage";

// Second trial of the new home page: design H (see /preview/home) with the
// changes from the 7 Dec 2026 comparison with other gyms' sites. Kept out of
// search engines and the sitemap until the owner picks one.
export const metadata: Metadata = {
  title: "S365 Fitness | ตัวอย่างหน้าแรกแบบใหม่ รอบ 2",
  description:
    "S365 Fitness ยิมย่านบางนา พื้นที่กว่า 1,000 ตารางเมตร เดินจาก BTS แบริ่งหรือ BTS บางนา 5 นาที มีเครื่องเวท ฟรีเวท โซนฟังก์ชันนัล และเทรนเนอร์ส่วนตัว ครั้งแรกมาเล่นฟรี และวัด InBody ฟรี",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

export default function PreviewHome2() {
  return <HomePage locale="th" layout="centered2" />;
}
