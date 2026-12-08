import type { NextConfig } from "next";

const config: NextConfig = {
  // Las evidencias (capturas y videos cortos) viajan en las acciones del formulario.
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
};

export default config;
