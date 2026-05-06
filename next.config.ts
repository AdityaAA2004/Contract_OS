import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow HMR WebSocket connections from ngrok tunnels in local dev.
  // Add your ngrok subdomain here if it changes (or use a paid ngrok static domain).
  allowedDevOrigins: [
    "harriette-superseraphical-hank.ngrok-free.dev",
    "*.ngrok-free.dev",
    "*.ngrok.io",
  ],
};

export default nextConfig;
