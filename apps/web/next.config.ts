import type { NextConfig } from "next";
import { parseApiOrigin } from "./src/lib/config";

parseApiOrigin(process.env.NEXT_PUBLIC_API_ORIGIN);

const uploadRequestLimit = 21 * 1024 * 1024;

const config: NextConfig = {
  poweredByHeader: false,
  experimental: {
    proxyClientMaxBodySize: uploadRequestLimit,
    serverActions: { bodySizeLimit: uploadRequestLimit },
  },
  logging: { incomingRequests: { ignore: [/\/auth\/callback(?:\?|$)/, /\/api\/emergency-locations\//] } },
};

export default config;
