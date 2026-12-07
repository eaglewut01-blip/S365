import type { Metadata } from "next";
import { HomePage } from "@/components/site/HomePage";

// The home page as it was until 8 Dec 2026, kept for the owner to compare with
// the new one or to go back to. Kept out of search engines and the sitemap.
export const metadata: Metadata = {
  title: "S365 Fitness | หน้าแรกแบบเดิม",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

export default function PreviewHomeOld() {
  return <HomePage locale="th" layout="classic" />;
}
