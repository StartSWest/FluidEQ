/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import engineKeyBridge from '../utils/engineKeyBridge';
import { reportError } from '../utils/logger';

/**
 * The on/off key as main holds it, '' where none is picked, and undefined
 * until main has said: a key offered to be picked in that moment would be
 * one its owner may have picked already.
 */
const useEngineKey = (): string | undefined => {
  const [held, setHeld] = useState<string>();
  useEffect(() => {
    let isLive = true;
    engineKeyBridge()
      ?.readEngineKey?.()
      .then((answer) => {
        if (isLive) {
          setHeld(typeof answer === 'string' ? answer : '');
        }
        return undefined;
      })
      .catch((error: unknown) =>
        reportError('Could not read the on/off key', error),
      );
    return () => {
      isLive = false;
    };
  }, []);
  return held;
};

export default useEngineKey;
