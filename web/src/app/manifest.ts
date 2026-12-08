import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "usap - talk to someone new",
    short_name: "usap",
    description: "Anonymous one-on-one text chats with random people. No sign-up.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b1020",
    theme_color: "#2f7cf6",
    categories: ["social"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
