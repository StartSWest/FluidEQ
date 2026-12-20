/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A platform branch's record of its racks (`platform-processing.ts`): the
 * receipts' sources stand for this tree only while the tree is the one the
 * racks were run on and the receipts are the ones it was run against. Every
 * way that pair can break gives the tree back as it is, and the receipts'
 * tests fail, which is what they are for.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  acceptedProcessingSources,
  PLATFORM_RECORD,
  VERIFIED_BY,
} from '../../../../.erb/scripts/platform-processing';

const TREE = { files: ['a.cpp', 'mac/b.cpp'], sha256: 'tree-of-this-branch' };
const MEASURED = { files: ['a.cpp'], sha256: 'measured-on-main' };

const rootWith = (record: unknown, receipt: unknown = MEASURED): string => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-platform-'));
  fs.mkdirSync(path.join(root, 'docs', 'dsp'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs/dsp/music-reference-audit.json'),
    JSON.stringify({ processingSources: receipt }),
  );
  if (record !== undefined) {
    fs.writeFileSync(path.join(root, PLATFORM_RECORD), JSON.stringify(record));
  }
  return root;
};

const RECORD = {
  schema: 1,
  measuredWith: MEASURED.sha256,
  tree: TREE.sha256,
  verifiedBy: VERIFIED_BY,
};

describe('the sources a receipt must name for this tree', () => {
  it('are the tree’s own where there is no record: main, as it always was', () => {
    expect(acceptedProcessingSources(rootWith(undefined), TREE)).toEqual(TREE);
  });

  it('are the ones main measured, once this tree’s racks were run', () => {
    expect(acceptedProcessingSources(rootWith(RECORD), TREE)).toEqual(MEASURED);
  });

  it('are the tree’s own again when a source changes after the run', () => {
    const edited = { ...TREE, sha256: 'tree-with-an-edit' };
    expect(acceptedProcessingSources(rootWith(RECORD), edited)).toEqual(edited);
  });

  it('are the tree’s own again when main renders its receipts anew', () => {
    const rendered = { files: ['a.cpp'], sha256: 'measured-again' };
    expect(acceptedProcessingSources(rootWith(RECORD, rendered), TREE)).toEqual(
      TREE,
    );
  });

  it('never take a record that names no run of the racks', () => {
    const unrun = { ...RECORD, verifiedBy: [VERIFIED_BY[0]] };
    expect(acceptedProcessingSources(rootWith(unrun), TREE)).toEqual(TREE);
    expect(
      acceptedProcessingSources(rootWith({ ...RECORD, schema: 2 }), TREE),
    ).toEqual(TREE);
    expect(acceptedProcessingSources(rootWith('not a record'), TREE)).toEqual(
      TREE,
    );
  });
});
