import pkg from "../../../package.json";

/**
 * Static app identity, read once from package.json so the About section and any
 * future surface stay in lockstep with the published version. Imported only by
 * server code, so the JSON never ships to the client bundle.
 */
export const APP_NAME = "Simplework";

/** Semver from package.json (e.g. "1.1.0-next.0"). */
export const APP_VERSION: string = pkg.version;

/** One calm line describing the app — reused in the About card. */
export const APP_TAGLINE = "A paper-first deep-work math study workspace.";
