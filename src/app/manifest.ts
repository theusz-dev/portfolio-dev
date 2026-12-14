import type { MetadataRoute } from "next";
import { defaultLocale } from "@/i18n/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Matheus Fernandes — theusz.dev",
    short_name: "theusz.dev",
    description: "Portfólio de Matheus Fernandes, desenvolvedor full stack (web e mobile).",
    start_url: `/${defaultLocale}`,
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
