import type { Locale } from "./site-texts";

type Text = Record<Locale, string>;

// The visitor tools and guides, in the order they appear on the home page.
// `ready: false` items are listed as coming soon and are not linked yet.
// 7 Dec 2026: the owner took down the separate tools page and took the home
// exercises guide and the machine how-to list out of this list. The machine
// pages (/machines) stay online, because the QR stickers on the machines open them.
export const tools: { id: string; path: string; tag: string; title: Text; desc: Text; ready?: boolean }[] = [
  {
    id: "bmi",
    path: "/tools/bmi",
    tag: "BMI",
    title: { th: "คำนวณค่า BMI", en: "BMI calculator" },
    desc: { th: "ใส่น้ำหนักกับส่วนสูง ดูว่าอยู่ในเกณฑ์ไหน", en: "Enter weight and height to see which range you are in." },
  },
  {
    id: "workout",
    path: "/tools/workout-plan",
    tag: "PLAN",
    title: { th: "วางแผนออกกำลังกาย", en: "Workout planner" },
    desc: { th: "เลือกเป้าหมายและจำนวนวัน รับตารางฝึกรายสัปดาห์", en: "Pick a goal and how many days you train to get a weekly plan." },
  },
  {
    id: "warmup",
    path: "/guides/pre-workout-stretching",
    tag: "WARM UP",
    title: { th: "ท่ายืดก่อนออกกำลังกาย", en: "Pre-workout warm-up" },
    desc: { th: "ท่าเคลื่อนไหวอุ่นร่างกาย 5 ถึง 8 นาทีก่อนเริ่มซ้อม", en: "Moving warm-up for 5 to 8 minutes before you train." },
  },
  {
    id: "crowd",
    path: "/tools/crowd",
    tag: "LIVE",
    title: { th: "ตอนนี้คนเยอะไหม", en: "How busy is it now" },
    desc: { th: "ดูจำนวนคนในยิมตอนนี้ก่อนออกจากบ้าน", en: "See how many people are in the gym before you leave home." },
  },
  {
    id: "stretch",
    path: "/guides/stretching",
    tag: "STRETCH",
    title: { th: "ท่ายืดหลังออกกำลังกาย", en: "Post-workout stretches" },
    desc: { th: "ยืดทีละส่วน คอ ไหล่ หลัง สะโพก ขา", en: "Stretch one area at a time: neck, shoulders, back, hips, legs." },
  },
];

export const comingSoon: Text = { th: "เร็วๆ นี้", en: "Coming soon" };

// Page titles and introductions for each tool or guide page.
export const toolPages = {
  bmi: {
    path: "/tools/bmi",
    eyebrow: "BMI",
    title: { th: "คำนวณค่า BMI", en: "BMI calculator" },
    intro: {
      th: "ค่าดัชนีมวลกายบอกคร่าวๆ ว่าน้ำหนักเหมาะกับส่วนสูงหรือไม่ ใช้เกณฑ์สำหรับคนเอเชีย",
      en: "Body mass index gives a rough idea of whether your weight suits your height. Uses the Asia-Pacific ranges.",
    },
  },
  workout: {
    path: "/tools/workout-plan",
    eyebrow: "WORKOUT PLAN",
    title: { th: "วางแผนออกกำลังกาย", en: "Workout planner" },
    intro: {
      th: "เลือกเป้าหมาย จำนวนวัน และสถานที่ฝึก รับตารางฝึกรายสัปดาห์ที่เริ่มทำได้ทันที",
      en: "Choose your goal, training days and where you train to get a weekly plan you can start today.",
    },
  },
  warmup: {
    path: "/guides/pre-workout-stretching",
    eyebrow: "WARM UP",
    title: { th: "ท่ายืดก่อนออกกำลังกาย", en: "Pre-workout warm-up" },
    intro: {
      th: "8 ท่าเคลื่อนไหวสำหรับอุ่นร่างกายก่อนซ้อม ใช้เวลาประมาณ 5 ถึง 8 นาที",
      en: "Eight moving exercises to warm up before you train, about 5 to 8 minutes.",
    },
  },
  stretch: {
    path: "/guides/stretching",
    eyebrow: "STRETCHING",
    title: { th: "ท่ายืดหลังออกกำลังกาย", en: "Post-workout stretches" },
    intro: {
      th: "ยืดทีละส่วนตั้งแต่คอถึงน่อง ใช้เวลาประมาณ 10 นาที",
      en: "One area at a time from neck to calves, in about 10 minutes.",
    },
  },
} as const;

export type ToolPageId = keyof typeof toolPages;
