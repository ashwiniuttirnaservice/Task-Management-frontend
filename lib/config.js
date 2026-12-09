// Server-side (SSR, Server Actions): use internal HTTP to avoid self-signed cert issues.
// Browser: NEXT_PUBLIC_API_URL is inlined at build time; API_URL is not exposed to the client.
export const API_BASE =
    process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:7004/api";
