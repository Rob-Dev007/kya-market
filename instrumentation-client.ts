import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "./sentry.config";

Sentry.init(sentryOptions);

// Mide las navegaciones del App Router.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
