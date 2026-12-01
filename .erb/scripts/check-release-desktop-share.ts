import { FLUIDWALLPAPERS_PACKAGE_FAMILIES } from '../../src/common/desktopShare/protocol';

/**
 * Refuses a release while desktop sharing still names FluidWallpapers' Store
 * package by Partner Center's placeholder (FluidWallpapers' one-engine design,
 * §5.2.4, §9.3 FEQ-2).
 *
 * FluidEQ looks for an installed FluidWallpapers by its MSIX package family
 * (`fluidWallpapersInstalled.ts`), from the list in the shared `protocol.ts`.
 * Until Partner Center reserves FluidWallpapers' name, that list holds
 * `PartnerCenter.IdentityName.TODO_…`, which no real install carries: a
 * FluidEQ shipped with it would never find the Store FluidWallpapers, and the
 * two apps would each play the desktop as if the other were not there. Nothing
 * at run time can tell, so the release is where it is caught. Run by
 * `pnpm package` (and so by `pnpm package:signed`) before anything is built.
 *
 * The fix is never here: FluidWallpapers fills the list in its own
 * `protocol.ts`, and FluidEQ copies the file again (`desktopShareUpstream`).
 */

/** Partner Center's stand-in for a name it has not reserved yet. */
const PLACEHOLDER = /^PartnerCenter\.IdentityName\./;

/** The families that are still Partner Center's placeholder. */
export const placeholderFamilies = (families: readonly string[]): string[] =>
  families.filter((family) => PLACEHOLDER.test(family));

if (require.main === module) {
  const found = placeholderFamilies(FLUIDWALLPAPERS_PACKAGE_FAMILIES);
  if (found.length > 0) {
    console.error(
      `Desktop sharing still names FluidWallpapers' Store package by its placeholder (${found.join(', ')}). ` +
        "FluidEQ would never find the Store build. Copy FluidWallpapers' protocol.ts once its Partner Center name is reserved.",
    );
    process.exit(1);
  }
  console.log(
    "Release check: FluidWallpapers' package families are real names.",
  );
}
