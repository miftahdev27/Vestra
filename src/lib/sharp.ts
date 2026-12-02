/** Loads the optional sharp dependency on demand.
 *  A host whose build missed sharp's native binary (serverless deploys do that) must not lose the
 *  whole upload route: the failure is caught here and uploads fall back to the original image. */
type SharpFn = typeof import("sharp").default;

let cached: SharpFn | null | undefined;

export async function loadSharp(): Promise<SharpFn | null> {
  if (cached !== undefined) return cached;
  try {
    const mod = (await import("sharp")) as unknown as { default?: SharpFn };
    cached = mod.default ?? (mod as unknown as SharpFn);
  } catch (e) {
    console.error("[uploads] sharp is unavailable — images are stored without resizing:", (e as Error).message);
    cached = null;
  }
  return cached;
}
