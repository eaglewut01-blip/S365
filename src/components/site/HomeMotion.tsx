"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Scroll and load animation for the trial home page. The page itself stays
// server-rendered: this wrapper only looks for marked elements inside it.
//
//   data-reveal            rises and fades in when it scrolls into view
//   data-stagger           its [data-stagger-item] children come in one after another
//   data-clip              a photo that is uncovered from the bottom up
//   data-count             a number that counts up from zero once
//   data-parallax          a background that drifts slower than the page
//   data-draw              a line that grows from the left
//
// Nothing is hidden until this code runs, so the page reads normally without
// JavaScript, and visitors who ask for reduced motion get no animation at all.
// Timings follow the GSAP and LottieFiles motion skills: transforms and opacity
// only, entrances ease out, a group finishes within about half a second.
export function HomeMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  // Phones: while the hero's own buttons are on screen, the bar fixed to the
  // bottom (MobileCtaBar) steps aside, so it never lies on top of them.
  useEffect(() => {
    const buttons = root.current?.querySelector("[data-hero-cta]");
    if (!buttons || typeof IntersectionObserver === "undefined") return;
    const html = document.documentElement;
    const observer = new IntersectionObserver(([entry]) => {
      html.setAttribute("data-hero-cta", entry.isIntersecting ? "on" : "off");
    });
    observer.observe(buttons);
    return () => {
      observer.disconnect();
      html.removeAttribute("data-hero-cta");
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);

        // Single elements: headings, paragraphs, buttons.
        const reveals = q("[data-reveal]");
        gsap.set(reveals, { autoAlpha: 0, y: 28 });
        ScrollTrigger.batch(reveals, {
          start: "top 90%",
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, overwrite: true }),
        });

        // Groups: cards, chips, list rows.
        q("[data-stagger]").forEach((group) => {
          const items = group.querySelectorAll("[data-stagger-item]");
          if (items.length === 0) return;
          const pop = group.getAttribute("data-stagger") === "pop";
          gsap.set(items, pop ? { autoAlpha: 0, scale: 0.9 } : { autoAlpha: 0, y: 36 });
          ScrollTrigger.create({
            trigger: group,
            start: "top 86%",
            once: true,
            onEnter: () =>
              gsap.to(items, {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                duration: pop ? 0.45 : 0.75,
                ease: "power3.out",
                // The whole group lands within half a second, however many items it has.
                stagger: { each: Math.min(0.09, 0.5 / items.length) },
                overwrite: true,
              }),
          });
        });

        // Photos uncovered from the bottom up.
        q("[data-clip]").forEach((photo) => {
          gsap.set(photo, { clipPath: "inset(100% 0% 0% 0%)" });
          ScrollTrigger.create({
            trigger: photo,
            start: "top 88%",
            once: true,
            onEnter: () => gsap.to(photo, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power3.out", clearProps: "clipPath" }),
          });
        });

        // Numbers count up once. The text keeps whatever follows the digits ("1,000+").
        q("[data-count]").forEach((el) => {
          const match = (el.textContent ?? "").match(/^([\d,]+)(.*)$/);
          if (!match) return;
          const target = Number(match[1].replace(/,/g, ""));
          if (!Number.isFinite(target) || target === 0) return;
          const suffix = match[2];
          const state = { value: 0 };
          const write = () => {
            el.textContent = Math.round(state.value).toLocaleString("en-US") + suffix;
          };
          write();
          gsap.to(state, {
            value: target,
            duration: 1.6,
            ease: "power2.out",
            delay: 0.6,
            onUpdate: write,
            // Starts just before the number scrolls into view, so a zero is never left showing on a short screen.
            scrollTrigger: { trigger: el, start: "top bottom+=60", once: true },
          });
        });

        // Backgrounds that move a little slower than the page.
        q("[data-parallax]").forEach((layer) => {
          const section = layer.closest("section") ?? layer;
          gsap.fromTo(layer, { yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true } });
        });
        q("[data-parallax-hero]").forEach((layer) => {
          const section = layer.closest("section") ?? layer;
          gsap.to(layer, { yPercent: 14, ease: "none", scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: true } });
        });

        // Lines that draw themselves, such as the one joining the three steps.
        q("[data-draw]").forEach((line) => {
          gsap.set(line, { scaleX: 0, transformOrigin: "left center" });
          ScrollTrigger.create({
            trigger: line,
            start: "top 86%",
            once: true,
            onEnter: () => gsap.to(line, { scaleX: 1, duration: 1.1, ease: "power2.inOut" }),
          });
        });
      });

      return () => mm.revert();
    },
    { scope: root }
  );

  return <div ref={root}>{children}</div>;
}
