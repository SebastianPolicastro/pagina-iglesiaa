import type { NextConfig } from "next";

const production = process.env.NODE_ENV === "production";
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${production ? "" : " 'unsafe-eval'"}`,
  "connect-src 'self' https://*.blob.vercel-storage.com https://vercel.com/api/blob/",
].join("; ");

const config: NextConfig = {
  experimental: { cpus: 1 },
  poweredByHeader: false,
  // El dominio anterior lleva al principal, a la misma página.
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "(?:www\\.)?esperanzaboedo\\.site" }], destination: "https://www.esperanzaboedo.com/:path*", permanent: true }];
  },
  async rewrites() { return [{ source: "/pdf/:id", destination: "/api/pdf/:id" }]; },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ...(production ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
      ],
    }];
  },
};

export default config;
