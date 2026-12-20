export const ENGINE_PREAMP_CHANNEL = 'engine-preamp';
export interface IEnginePreamp {
  gainDb: number;
  enabled: boolean;
  active: boolean;
}

/**
 * The range of the automatic preamp an engine can report, in dB.
 *
 * Not 0 at the top. Since Punch (engine 1.36) Auto normalize holds the level
 * up to `kPunchMaxDb` (12 dB, `config.h`) over where the peaks fit, and the
 * engine reports that level, above unity (`OutputGuard::gain_db`). The reader
 * used to refuse anything over 0 dB as corrupt and close the connection, and
 * the DSP page's readings travel on that same connection: with Auto normalize
 * on and Punch over 0, every stage's graph and readout went blank and the
 * Preamp dial sat at 0.00 (Ivan, 2026-12-14: "when auto normalize is on DSP
 * graphs doesn't work, only curve does").
 */
export const ENGINE_PREAMP_MIN_DB = -240;
export const ENGINE_PREAMP_MAX_DB = 12;
