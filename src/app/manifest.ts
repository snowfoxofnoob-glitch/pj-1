import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HydroFlow — Theo dõi uống nước & Nhắc nhở thông minh",
    short_name: "HydroFlow",
    description:
      "Ứng dụng theo dõi uống nước hằng ngày, tính hệ số bù nước và nhắc nhở thông minh đa thiết bị.",
    start_url: "/",
    display: "standalone",
    background_color: "#f0f9ff",
    theme_color: "#0ea5e9",
    lang: "vi",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
