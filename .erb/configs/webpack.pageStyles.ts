/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import webpack from 'webpack';
import { cutPageStyles, wordsIn } from '../scripts/pageStyles';

const NAME = 'PageStylesPlugin';

/** Names, on a piece's link, the chunks that need it. */
const NEEDED_BY = 'data-chunks';

/**
 * The fewest letters worth a file of their own: under it a rule is read with
 * its neighbours (`cutPageStyles`).
 */
const LEAST = 6_000;

/**
 * Runs in the window: a chunk is here once the styles only it uses are. An
 * `import()` waits for its chunks, so a page is never drawn undressed and
 * nothing in the window has to ask for a style. A link that fails is switched
 * off again, and the next `import()` asks for it anew.
 */
const ARRIVING = `
var arriving = new Map();
${webpack.RuntimeGlobals.ensureChunkHandlers}.pageStyles = (chunkId, promises) => {
  document.querySelectorAll('link[${NEEDED_BY}~="' + chunkId + '"]').forEach((link) => {
    if (!arriving.has(link)) {
      arriving.set(link, new Promise((resolve, reject) => {
        link.onload = resolve;
        link.onerror = () => {
          link.disabled = true;
          arriving.delete(link);
          reject(new Error('Loading styles ' + link.href + ' failed.'));
        };
        link.disabled = false;
      }));
    }
    promises.push(arriving.get(link));
  });
};`;

class ArrivingStyles extends webpack.RuntimeModule {
  constructor(private readonly code: string) {
    // After the loader it joins: before it, there is nothing to join.
    super('arriving styles', webpack.RuntimeModule.STAGE_ATTACH);
  }

  generate(): string {
    return this.code;
  }
}

/**
 * Cuts the window's one stylesheet where a page's own rules begin and end
 * (`.erb/scripts/pageStyles.ts`), and links the pieces in the order they had.
 * The pieces only some chunks can use are linked switched off: the browser
 * does not fetch a link that is, and keeps its place in the cascade for it.
 */
export default class PageStylesPlugin {
  /** `entry` is the window's; `sheet`, the file its styles are written to. */
  constructor(
    private readonly entry: string,
    private readonly sheet: string,
  ) {}

  apply(compiler: webpack.Compiler): void {
    compiler.hooks.thisCompilation.tap(NAME, (compilation) => {
      let isWaitedFor = false;
      compilation.hooks.runtimeRequirementInTree
        .for(webpack.RuntimeGlobals.ensureChunkHandlers)
        .tap(NAME, (chunk) => {
          if (chunk.name === this.entry) {
            isWaitedFor = true;
            compilation.addRuntimeModule(chunk, new ArrivingStyles(ARRIVING));
          }
        });

      const neededBy = new Map<string, string>();
      compilation.hooks.processAssets.tap(
        {
          name: NAME,
          // Ahead of the minimizers, which then take each piece whole and
          // cannot drop a rule of one for its repeat in another.
          stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE - 1,
        },
        () => this.cut(compilation, neededBy),
      );
      HtmlWebpackPlugin.getHooks(compilation).alterAssetTags.tap(
        NAME,
        (data) => {
          const waiting = data.assetTags.styles.flatMap(({ attributes }) => {
            const file = path.posix.basename(String(attributes.href));
            const chunks = neededBy.get(file);
            return chunks ? [{ attributes, chunks }] : [];
          });
          // A piece neither linked nor waited for is a page drawn undressed,
          // and nothing else would say so.
          if (!isWaitedFor || waiting.length !== neededBy.size) {
            throw new Error(
              `${NAME}: ${waiting.length} of ${neededBy.size} waiting pieces linked, ${isWaitedFor ? 'and' : 'none'} waited for`,
            );
          }
          waiting.forEach(({ attributes, chunks }) => {
            attributes[NEEDED_BY] = chunks;
            attributes.disabled = true;
          });
          return data;
        },
      );
    });
  }

  private cut(
    compilation: webpack.Compilation,
    neededBy: Map<string, string>,
  ): void {
    const opening = compilation.namedChunks.get(this.entry);
    const sheet = compilation.getAsset(this.sheet);
    if (!opening || !sheet) {
      throw new Error(`${NAME}: no ${this.entry} chunk with ${this.sheet}`);
    }
    const wordsOf = (chunk: webpack.Chunk) =>
      wordsIn(
        [...chunk.files]
          .filter((file) => file.endsWith('.js'))
          .map((file) => String(compilation.getAsset(file)?.source.source()))
          .join('\n'),
      );
    const pieces = cutPageStyles(
      String(sheet.source.source()),
      wordsOf(opening),
      new Map(
        [...opening.getAllAsyncChunks()].map((chunk) => [
          String(chunk.id),
          wordsOf(chunk),
        ]),
      ),
      LEAST,
    );
    compilation.deleteAsset(this.sheet);
    pieces.forEach(({ css, chunks }, index) => {
      const file = this.sheet.replace(
        '.css',
        `-${String(index).padStart(2, '0')}.css`,
      );
      compilation.emitAsset(file, new webpack.sources.RawSource(css));
      opening.files.add(file);
      if (chunks.length > 0) {
        neededBy.set(file, chunks.join(' '));
      }
    });
  }
}
