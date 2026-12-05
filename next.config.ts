import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Barrel-optimize the motion import so only the pieces actually used are
  // bundled — smaller client JS, faster parse/hydrate. No runtime/UI change.
  experimental: {
    optimizePackageImports: ["motion"],
  },
  // The standalone pages were folded into Home (Nov 2026). Old links from
  // search results, the resume, and socials land on the matching chapter.
  async redirects() {
    return [
      { source: "/about", destination: "/#home-about-preview", permanent: true },
      { source: "/experience", destination: "/#home-experience-preview", permanent: true },
      { source: "/projects", destination: "/#home-projects-preview", permanent: true },
      { source: "/contact", destination: "/#home-contact", permanent: true },
      { source: "/services", destination: "/#home-contact", permanent: true },
      { source: "/collaborate", destination: "/#home-contact", permanent: true },
      { source: "/tracker", destination: "/", permanent: true },
    ];
  },
  // Hero footage, posters, portraits and project previews used to be
  // revalidated with the server on every visit. A day of browser caching
  // (then serve-stale while refreshing) saves returning visitors those round
  // trips. The resume is left alone so a new upload shows up immediately.
  async headers() {
    const media = "public, max-age=86400, stale-while-revalidate=604800";
    return [
      ...["hero", "sky", "project-previews", "portrait", "og"].map((folder) => ({
        source: `/media/${folder}/:path*`,
        headers: [{ key: "Cache-Control", value: media }],
      })),
      // Font files carry a content hash in their name (scripts/fonts), so a
      // given URL never changes and can be cached for good, like next/font's.
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
