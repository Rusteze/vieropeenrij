import type { MetadataRoute } from "next";
import { getSiteOrigin } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteOrigin();
  const paths = ["", "/game", "/result", "/study", "/associaties", "/hall-of-fame", "/privacy", "/cookies"];

  return paths.map((path) => ({
    url: `${base}${path === "" ? "/" : path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));
}
