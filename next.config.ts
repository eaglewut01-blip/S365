import type { NextConfig } from "next";

// Photos uploaded from the back office are served from this project's
// Supabase Storage; allow next/image to optimise them.
const remotePatterns: NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]> = [];
try {
  const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  if (supabase.protocol === "https:") {
    remotePatterns.push({
      protocol: "https",
      hostname: supabase.hostname,
      pathname: "/storage/v1/object/public/**",
    });
  }
} catch {
  // Supabase is not configured yet: the site only uses its built-in photos.
}

const nextConfig: NextConfig = {
  images: { remotePatterns },
  // Pages that were taken down (the meal planner, then on 7 Dec 2026 the tools
  // list and the home exercises guide): send old links to the tools on the home page.
  async redirects() {
    const gone = ["/tools", "/tools/meal-plan", "/guides/home-workout"];
    return [
      ...gone.flatMap((source) => [
        { source, destination: "/#tools", permanent: false },
        { source: `/en${source}`, destination: "/en#tools", permanent: false },
      ]),
      // The trial that became the home page on 8 Dec 2026.
      { source: "/preview/home-2", destination: "/", permanent: false },
      { source: "/preview/home-2-en", destination: "/en", permanent: false },
    ];
  },
};

export default nextConfig;
