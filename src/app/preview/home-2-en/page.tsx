import type { Metadata } from "next";
import { HomePage } from "@/components/site/HomePage";

// The English version of the second trial home page (see /preview/home-2).
export const metadata: Metadata = {
  title: "S365 Fitness | Home page preview, round 2",
  description:
    "S365 Fitness is a gym of over 1,000 square metres in Bang Na, Bangkok, five minutes on foot from BTS Bearing or BTS Bang Na, with machines, free weights, a functional zone and personal trainers. Your first visit is free, with a free InBody scan.",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

export default function PreviewHome2En() {
  return <HomePage locale="en" layout="centered2" />;
}
