/** Ambient declarations shared across apps (add triple-slash or include in tsconfig). */
export {};

declare global {
  /** Optional app name for debugging / analytics */
  var __APP_NAME__: string | undefined;
}
