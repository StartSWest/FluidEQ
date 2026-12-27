/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The engine's folder is resolved in half a dozen places, and the sound core
 * has to know it before main is gone: the session says every change of it,
 * whoever made it.
 */

import createMainSession from '../../../main/mainSession';

describe('the session saying its engine folder changed', () => {
  it('says each change once, and a folder set to what it is says nothing', () => {
    const heard: string[] = [];
    const session = createMainSession((configPath) => heard.push(configPath));

    session.configPath = 'C:\\engine\\config';
    session.configPath = 'C:\\engine\\config';
    session.configPath = 'D:\\apo\\config';
    session.configPath = '';

    expect(heard).toEqual(['C:\\engine\\config', 'D:\\apo\\config', '']);
    expect(session.configPath).toBe('');
  });

  it('keeps the folder with nobody listening', () => {
    const session = createMainSession();

    session.configPath = 'C:\\engine\\config';

    expect(session.configPath).toBe('C:\\engine\\config');
  });
});
