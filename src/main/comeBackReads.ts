/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * How old an answer about the news, the scene announcements or this
 * account's scene reviews may be before somebody coming back to the computer
 * asks the server for it again (`comeBackSignals.ts`).
 *
 * Every focus of the window is a come-back, so these were asked for about
 * eleven times a day per install: on 2026-12-16, 20,191 news reads, 3,692
 * announcement reads and 3,213 review reads, nearly all answered with what
 * the app already had, on a server over its monthly download allowance.
 * Launch and every account change still ask at once, and so does anything a
 * person does on purpose (opening their scenes, the news's own retry after a
 * failed read). Four hours is the age the membership and the owned scenes
 * already keep (`SCENE_STORE_STALE_AFTER_MS`): news is days long, and an
 * announcement a few hours late costs nothing.
 *
 * Not for the block list (`BLOCK_LIST_STALE_AFTER_MS`): that is how a harmful
 * scene is taken down, and its own fifteen minutes say why.
 */
export const COME_BACK_READ_AFTER_MS = 4 * 60 * 60 * 1000;
