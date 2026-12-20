/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import { useLibraryPlayerSession } from './LibraryPlayerContext';
import { answerLibraryPlay } from './libraryPlayRequests';

/**
 * The Library player answering a press made outside its tree
 * (`libraryPlayRequests.ts`). Headless, mounted inside the player for as
 * long as the player is.
 */
const LibraryPlayAnswer = () => {
  const session = useLibraryPlayerSession();
  // Read at the press: the session object changes as the queue does.
  const latest = useRef(session);
  latest.current = session;
  useEffect(
    () =>
      answerLibraryPlay((ids, startId) =>
        latest.current.playTracks([...ids], startId),
      ),
    [],
  );
  return null;
};

export default LibraryPlayAnswer;
