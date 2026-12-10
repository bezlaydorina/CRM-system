import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bezlay Solutions CRM",
    short_name: "Bezlay Solutions",
    description: "Bezlay Solutions ügynökségi CRM és ügyfélportál",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f2ea",
    theme_color: "#4a102a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
