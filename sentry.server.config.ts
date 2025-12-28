// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://588e31978a5fab5a1bea6ec756cebc4c@o4510611525206016.ingest.de.sentry.io/4510611526910032",
  integrations: [
        // Add the Vercel AI SDK integration to sentry.server.config.ts
     Sentry.vercelAIIntegration({
            recordInputs: true,
            recordOutputs: true,
     }),
     Sentry.consoleLoggingIntegration({levels:['log', 'error', 'warn']}),
  ],
  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,

  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Enable sending user PII (Personally Identifiable Information)
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/options/#sendDefaultPii
  sendDefaultPii: true,
});
