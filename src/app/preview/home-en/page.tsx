import type { Metadata } from "next";
import { HomePage } from "@/components/site/HomePage";

// The English version of the trial home page layout (see /preview/home).
export const metadata: Metadata = {
  title: "S365 Fitness | Home page preview",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

export default function PreviewHomeEn() {
  return <HomePage locale="en" layout="centered" />;
}
