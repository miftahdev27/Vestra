import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // sharp and the AWS SDK ship native/optional files that must be required at runtime, not bundled —
  // bundling them into the deployed function is what broke /api/admin/upload on Vercel.
  serverExternalPackages: ["sharp", "@aws-sdk/client-s3"],
};

export default nextConfig;
