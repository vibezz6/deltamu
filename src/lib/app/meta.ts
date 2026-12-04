import pkg from "../../../package.json";

/**
 * Static app identity, read once from package.json so the About section and any
 * future surface stay in lockstep with the published version. Imported only by
 * server code, so the JSON never ships to the client bundle.
 */
export const APP_NAME = "DeltaMu";

/** Semver from package.json. */
export const APP_VERSION: string = pkg.version;

/** One calm line describing the app — reused in the About card. */
export const APP_TAGLINE =
  "Adaptive math mastery — diagnostic placement, prerequisite graph, and spaced review.";
