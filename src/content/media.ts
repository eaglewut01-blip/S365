import type { StaticImageData } from "next/image";

import heroLoma from "@/assets/site/hero/hero-loma.jpg";
import wallWide from "@/assets/site/hero/wall-wide.jpg";
import storefrontDusk from "@/assets/site/hero/storefront.jpg";

import aun from "@/assets/site/trainers/aun.jpg";
import aunFun from "@/assets/site/trainers/aun-fun.jpg";
import boy from "@/assets/site/trainers/boy.jpg";
import jame from "@/assets/site/trainers/jame.jpg";
import jameFun from "@/assets/site/trainers/jame-fun.jpg";
import jeeno from "@/assets/site/trainers/jeeno.jpg";
import jeenoFun from "@/assets/site/trainers/jeeno-fun.jpg";
import loma from "@/assets/site/trainers/loma.jpg";
import lomaFun from "@/assets/site/trainers/loma-fun.jpg";
import pure from "@/assets/site/trainers/pure.jpg";
import sammy from "@/assets/site/trainers/sammy.jpg";
import sammyFun from "@/assets/site/trainers/sammy-fun.jpg";
import tar from "@/assets/site/trainers/tar.jpg";
import tarFun from "@/assets/site/trainers/tar-fun.jpg";

import gymWallFloor from "@/assets/site/gym/wall-floor.jpg";
import gymDumbbells from "@/assets/site/gym/dumbbells.jpg";
import gymLegPress from "@/assets/site/gym/leg-press.jpg";
import gymChestPress from "@/assets/site/gym/chest-press.jpg";
import gymEzBars from "@/assets/site/gym/ez-bars.jpg";
import gymSkiErg from "@/assets/site/gym/skierg.jpg";
import gymGlute from "@/assets/site/gym/glute.jpg";
import gymFloorMachines from "@/assets/site/gym/floor-machines.jpg";
import gymFloorDumbbells from "@/assets/site/gym/floor-dumbbells.jpg";
import gymPlates from "@/assets/site/gym/plates.jpg";
import gymBumperRack from "@/assets/site/gym/bumper-rack.jpg";
import gymMedicineBalls from "@/assets/site/gym/medicine-balls.jpg";
import gymLogoWall from "@/assets/site/gym/logo-wall.jpg";
import gymTee from "@/assets/site/gym/tee.jpg";

import classGroup from "@/assets/site/community/class-group.jpg";
import classRowers from "@/assets/site/community/class-rowers.jpg";
import classCircle from "@/assets/site/community/class-circle.jpg";
import classSandbag from "@/assets/site/community/class-sandbag.jpg";

import eventSandbag from "@/assets/site/community/event-sandbag.jpg";
import eventErg from "@/assets/site/community/event-erg.jpg";
import eventSled from "@/assets/site/community/event-sled.jpg";
import eventRope from "@/assets/site/community/event-rope.jpg";
import eventCarry from "@/assets/site/community/event-carry.jpg";
import eventSmile from "@/assets/site/community/event-smile.jpg";
import eventJump from "@/assets/site/community/event-jump.jpg";
import eventSlamball from "@/assets/site/community/event-slamball.jpg";

import result01 from "@/assets/site/results/result-01.jpg";
import result02 from "@/assets/site/results/result-02.jpg";
import result03 from "@/assets/site/results/result-03.jpg";
import result04 from "@/assets/site/results/result-04.jpg";
import result05 from "@/assets/site/results/result-05.jpg";
import result06 from "@/assets/site/results/result-06.jpg";
import result07 from "@/assets/site/results/result-07.jpg";
import result08 from "@/assets/site/results/result-08.jpg";

export interface Photo {
  src: StaticImageData;
  alt: string;
  /** Result posters: the trainer who ran the programme. The results page groups posters by it. */
  title?: string;
  /** CSS object-position for cropped tiles, when the subject is off-centre. */
  position?: string;
}

export const hero: Photo = {
  src: heroLoma,
  alt: "เทรนเนอร์ S365 เดินถือเคตเทิลเบลล์สองข้างบนลู่หญ้าเทียมในยิม",
};

export const wall: Photo = {
  src: wallWide,
  alt: "โซนเครื่องเวทของ S365 Fitness กับผนังตัวเลข 0123465789 ที่เลข 3 6 5 เป็นสีเหลือง",
};

// The front of the building at dusk (retouched: lamp post and wires removed).
export const storefront: Photo = {
  src: storefrontDusk,
  alt: "หน้าร้าน S365 Fitness ยามเย็น ป้ายโลโก้บนอาคารและลานจอดรถด้านหน้า",
  position: "62% 70%",
};

export const trainers: (Photo & { name: string })[] = [
  { name: "Aun", src: aun, alt: "PT Aun กำลังยกบาร์เบลล์ในแร็ก" },
  { name: "Boy", src: boy, alt: "PT Boy กำลังฝึกดัมเบลล์โรว์" },
  { name: "Jame", src: jame, alt: "PT Jame กำลังดันสเลดบนลู่หญ้าเทียม" },
  { name: "Jeeno", src: jeeno, alt: "PT Jeeno ถือเมดิซินบอล" },
  { name: "Loma", src: loma, alt: "PT Loma เดินถือเคตเทิลเบลล์สองข้าง" },
  { name: "Pure", src: pure, alt: "PT Pure แบกแซนด์แบ็กทำท่าลันจ์" },
  { name: "Sammy", src: sammy, alt: "PT Sammy กำลังเหวี่ยงแบตเทิลโรป" },
  { name: "Tar", src: tar, alt: "PT Tar ยืนกอดอกหน้าแร็ก" },
];

// A second, more playful photo of a trainer, keyed by the trainer's name in lower case.
// The trial home page swaps to it while the trainer's tile is hovered, or when it is tapped on a phone.
export const trainerSecondPhotos: Record<string, Photo> = {
  aun: { src: aunFun, alt: "PT Aun ก้มยกบาร์เบลล์จากพื้น" },
  jame: { src: jameFun, alt: "PT Jame ยกบาร์เบลล์ขึ้นจากพื้น คาดแผ่นรองหน้าท้อง" },
  jeeno: { src: jeenoFun, alt: "PT Jeeno กางแขนดึงสายเคเบิลสองข้าง" },
  loma: { src: lomaFun, alt: "PT Loma ย่อตัวสควอตโดยมีบาร์เบลล์พาดบ่า", position: "50% 35%" },
  sammy: { src: sammyFun, alt: "PT Sammy ยิ้มขณะยกดัมเบลล์หน้าผนังตัวเลข" },
  tar: { src: tarFun, alt: "PT Tar นั่งยกดัมเบลล์ ใส่หูฟัง" },
};

export const gymPhotos: Photo[] = [
  { src: gymDumbbells, alt: "ชั้นวางดัมเบลล์เรียงยาวในโซนฟรีเวท" },
  { src: gymWallFloor, alt: "โซนเครื่องเวทและผนังตัวเลขของยิม" },
  { src: gymLegPress, alt: "เครื่องเลกเพรสแบบใส่แผ่นน้ำหนัก" },
  { src: gymChestPress, alt: "เครื่องเชสต์เพรส" },
  { src: gymEzBars, alt: "ชั้นวาง EZ bar น้ำหนัก 15 ถึง 25 กิโลกรัม" },
  { src: gymSkiErg, alt: "เครื่อง SkiErg สองเครื่องริมหน้าต่าง" },
  { src: gymGlute, alt: "เครื่องฝึกกล้ามเนื้อสะโพก" },
];

// One photo per gym zone, in the same order as `zones` in site.ts.
export const zonePhotos: Photo[] = [
  { src: gymChestPress, alt: "เครื่องเชสต์เพรสในโซนแมชชีน" },
  { src: gymDumbbells, alt: "ชั้นวางดัมเบลล์เรียงยาวในโซนฟรีเวท" },
  { src: heroLoma, alt: "เทรนเนอร์ S365 เดินถือเคตเทิลเบลล์สองข้างบนลู่หญ้าเทียม", position: "55% 78%" },
  { src: gymSkiErg, alt: "เครื่อง SkiErg สองเครื่องริมหน้าต่าง", position: "50% 70%" },
];

// The three photos shown in the community section: one at the gym, two from race day.
export const communityHighlights: Photo[] = [
  { src: classGroup, alt: "สมาชิกและเทรนเนอร์ถ่ายรูปหมู่หลังคลาสหน้าโลโก้ S365 Fitness" },
  { src: eventSled, alt: "นักกีฬาทีม S365 ดันสเลดในสนามแข่ง HYROX", position: "50% 20%" },
  { src: eventJump, alt: "สมาชิกทีม S365 กระโดดฉลองหน้าป้ายเวลาเข้าเส้นชัย HYROX" },
];

export const classPhotos: Photo[] = [
  { src: classGroup, alt: "สมาชิกและเทรนเนอร์ถ่ายรูปหมู่หลังคลาสหน้าโลโก้ S365 Fitness" },
  { src: classRowers, alt: "สมาชิกฝึกเครื่องกรรเชียงบกในเซสชันกลุ่ม" },
  { src: classCircle, alt: "สมาชิกนั่งล้อมวงยืดเหยียดหลังเซสชันกลุ่ม" },
  { src: classSandbag, alt: "สมาชิกฝึกยกแซนด์แบ็กในเซสชันกลุ่ม" },
];

// Ordered so the masonry columns come out at similar heights (tall + wide pairs).
export const eventPhotos: Photo[] = [
  { src: eventSled, alt: "นักกีฬาทีม S365 ดันสเลดในสนามแข่ง HYROX" },
  { src: eventErg, alt: "นักกีฬาทีม S365 บนเครื่องเอิร์กในสนามแข่ง DEKA" },
  { src: eventSandbag, alt: "นักกีฬาทีม S365 แบกแซนด์แบ็กทำท่าลันจ์ในสนามแข่ง" },
  { src: eventRope, alt: "นักกีฬาทีม S365 ดึงเชือกสเลดในสนามแข่ง HYROX" },
  { src: eventSmile, alt: "สมาชิกทีม S365 ยิ้มถือของที่ระลึก HYROX Bangkok" },
  { src: eventCarry, alt: "นักกีฬาทีม S365 เดินถือเคตเทิลเบลล์ในด่าน Farmers Carry" },
  { src: eventSlamball, alt: "นักกีฬาทีม S365 ยกสแลมบอลในสนามแข่ง DEKA FIT" },
  { src: eventJump, alt: "สมาชิกทีม S365 กระโดดฉลองหน้าป้ายเวลาเข้าเส้นชัย HYROX" },
];

export const results: Photo[] = [
  { src: result01, title: "Jeeno", alt: "ผลลัพธ์ก่อนและหลังของสมาชิก โปรแกรมโดย PT Jeeno ระยะเวลา 4 เดือน" },
  { src: result02, title: "Sammy", alt: "ผลลัพธ์ก่อนและหลังของสมาชิก โปรแกรมโดย PT Sammy น้ำหนักจาก 130 เหลือ 121 กิโลกรัม" },
  { src: result03, title: "Aun", alt: "ผลลัพธ์ก่อนและหลังของสมาชิก โปรแกรมโดย PT Aun ตั้งแต่เดือนที่ 2 ถึงเดือนที่ 8" },
  { src: result04, title: "Boy", alt: "ผลลัพธ์ก่อนและหลังของสมาชิก โปรแกรมโดย PT Boy ระยะเวลา 3 เดือน" },
  { src: result05, title: "Boy", alt: "ผลลัพธ์ก่อนและหลังของสมาชิก โปรแกรมโดย PT Boy ระยะเวลา 3 เดือน" },
  { src: result06, title: "Jeeno", alt: "ผลลัพธ์ก่อนและหลังของสมาชิก โปรแกรมโดย PT Jeeno ระยะเวลา 6 เดือน" },
  { src: result07, title: "Jeeno", alt: "ผลลัพธ์ก่อนและหลังของสมาชิก โปรแกรมโดย PT Jeeno ระยะเวลา 8 เดือน" },
  { src: result08, title: "Sammy", alt: "ผลลัพธ์ก่อนและหลังของสมาชิก โปรแกรมโดย PT Sammy ระยะเวลา 4 เดือน" },
];

// ---- Home page since 8 Dec 2026 (began as the trial at /preview/home-2) ----
// Photos from the gym's own Facebook album of the floor, added on 7 Dec 2026.

// The hero changes photo every few seconds. The first slide is the photo the
// owner chose in the back office (or the wall photo); these follow it.
export const heroSlides: Photo[] = [
  { src: classRowers, alt: "สมาชิกฝึกเครื่องกรรเชียงบกในเซสชันกลุ่ม", position: "50% 45%" },
  { src: classSandbag, alt: "สมาชิกฝึกยกแซนด์แบ็กในเซสชันกลุ่ม", position: "50% 30%" },
];

// One photo per gym zone for the trial page, in the same order as `zonePhotos`.
export const zonePhotosTrial: Photo[] = [
  { src: gymFloorMachines, alt: "โซนเครื่องเวทหน้าผนังตัวเลขของยิม", position: "50% 60%" },
  { src: gymFloorDumbbells, alt: "ชั้นวางดัมเบลล์และม้านั่งในโซนฟรีเวท", position: "50% 55%" },
  { src: heroLoma, alt: "เทรนเนอร์ S365 เดินถือเคตเทิลเบลล์สองข้างบนลู่หญ้าเทียม", position: "55% 78%" },
  { src: gymSkiErg, alt: "เครื่อง SkiErg สองเครื่องริมหน้าต่าง", position: "50% 70%" },
];

// A moving strip of close-ups from around the gym floor.
export const gymStrip: Photo[] = [
  { src: gymPlates, alt: "แผ่นน้ำหนักบนบาร์เบลล์" },
  { src: gymLogoWall, alt: "ผนังโลโก้ S365 Fitness เหนือแร็กฟังก์ชันนัล" },
  { src: gymBumperRack, alt: "ชั้นเก็บบาร์และแผ่นน้ำหนักสำหรับคลาส" },
  { src: gymMedicineBalls, alt: "เมดิซินบอลและแซนด์แบ็กบนชั้นวาง" },
  { src: gymEzBars, alt: "ชั้นวาง EZ bar น้ำหนัก 15 ถึง 25 กิโลกรัม" },
  { src: gymLegPress, alt: "เครื่องเลกเพรสแบบใส่แผ่นน้ำหนัก" },
  { src: gymTee, alt: "เสื้อยืด S365 Stronger Everyday แขวนที่แร็ก" },
  { src: gymGlute, alt: "เครื่องฝึกกล้ามเนื้อสะโพก" },
];
