import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets phones on the local network open the dev server
  allowedDevOrigins: ["192.168.100.4"],
};

export default nextConfig;
