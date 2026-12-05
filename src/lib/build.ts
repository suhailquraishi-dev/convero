/** Which release is running. Set at build time in next.config.ts; safe to show publicly. */
export const RELEASE = {
  version: process.env.NEXT_PUBLIC_RELEASE_VERSION ?? "0.0.0",
  commit: process.env.NEXT_PUBLIC_RELEASE_COMMIT ?? "unknown",
  environment: process.env.NEXT_PUBLIC_RELEASE_ENV ?? "local",
};

/** ISO time the build ran, set in next.config.ts. */
export const BUILT_AT = process.env.RELEASE_BUILT_AT ?? "unknown";

/** "0.2.0+7b3511c" */
export const BUILD_ID = `${RELEASE.version}+${RELEASE.commit}`;
