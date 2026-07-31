import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O .deb embarca o servidor Next inteiro; standalone gera um server.js com
  // apenas as dependencias necessarias.
  output: "standalone",
};

export default nextConfig;
