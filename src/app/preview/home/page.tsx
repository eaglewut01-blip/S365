import type { Metadata } from "next";
import { HomePage } from "@/components/site/HomePage";

// A trial layout of the home page for the owner to look at before it replaces
// the real one. Kept out of search engines and the sitemap.
export const metadata: Metadata = {
  title: "S365 Fitness | ตัวอย่างหน้าแรกแบบใหม่",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

export default function PreviewHome() {
  return <HomePage locale="th" layout="centered" />;
}
