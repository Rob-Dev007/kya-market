import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';

const nextConfig: NextConfig = {
  images:{
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  
};

// org, project y authToken se leen de SENTRY_ORG, SENTRY_PROJECT y
// SENTRY_AUTH_TOKEN. Sin token el build funciona igual y no sube source maps;
// con token los sube y los borra del output para no publicar el código fuente.
export default withSentryConfig(nextConfig, {
  silent: !process.env.CI,
  widenClientFileUpload: true,
  telemetry: false,
});
