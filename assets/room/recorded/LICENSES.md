# The Room library's recordings

Each `.fqroom` beside this file is a real room as somebody recorded it, cut to
what is heard and written in FluidEQ's own form (`src/common/dsp/roomRecording.ts`).
They are built by a script from the authors' files and never edited by hand. The
app names the author, the licence and the source of each, and says it was
adapted. Every licence below was read at its author's own page on 2026-12-24.

| File | Recording | Licence |
|---|---|---|
| `643981682` bbc listening room | *An impulse response dataset for dynamic data-based auralisation of advanced sound systems*, Chris Pike, BBC R&D, 2016. https://github.com/bbc/bbcrd-brirs | CC BY-SA 4.0 |
| `361899759` wdr control room 1, `963384156` wdr control room 7 | *A Spatial Audio Impulse Response Compilation Captured at the WDR Broadcast Studios*, P. Stade, B. Bernschütz, M. Rühl, TH Köln, 2012. https://zenodo.org/records/3930833 | CC BY 4.0 |
| `124309763` york audio lab | *SADIE II Database*, C. Armstrong, L. Thresh, G. Kearney, University of York, 2018. https://zenodo.org/records/10886409 | Apache License 2.0 |

`643981682.fqroom` is adapted from a CC BY-SA 4.0 work and is itself
under CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/

What was changed in all of them: only the head's forward position and the
speakers at ear level were kept, and the end of each recording was cut where 70
dB of its energy had gone. The app matches the level when it plays them.

## Not included

ASH-IR-Dataset and ASH-Listening-Set, the Salford-BBC SBSBRIR set and RAVes are
for non-commercial use. HeSuVi's files are recordings of other companies'
products. None of them is shipped or fetched by the app; a listener who has them
opens them from their own disk.
