/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/** Complete interface dictionary, assembled from the English feature modules. */
import { Dictionary } from '../en';
import karaoke from './karaoke';
import karaokeScore from './karaokeScore';
import eq from './eq';
import app from './app';
import appProcesses from './appProcesses';
import outOfSight from './outOfSight';
import look from './look';
import video from './video';
import library from './library';
import songEq from './songEq';
import songSound from './songSound';
import autoEq from './autoEq';
import dsp from './dsp';
import dspDeEsser from './dspDeEsser';
import dspCurve from './dspCurve';
import dspFootsteps from './dspFootsteps';
import dspDynamics from './dspDynamics';
import dspKnobEq from './dspKnobEq';
import dspDialogue from './dspDialogue';
import dspRecordedRooms from './dspRecordedRooms';
import dspStageSave from './dspStageSave';
import ownPresets from './ownPresets';
import presetShare from './presetShare';
import gamingShare from './gamingShare';
import presetRating from './presetRating';
import presetCommunity from './presetCommunity';
import wavePreset from './wavePreset';
import gaming from './gaming';
import mic from './mic';
import features from './features';
import remoteAudio from './remoteAudio';
import tour from './tour';
import tour24 from './tour24';
import tour26 from './tour26';
import tour27 from './tour27';
import tour31 from './tour31';
import tour32 from './tour32';
import help from './help';
import helpDetails from './helpDetails';
import keys from './keys';
import about from './about';
import account from './account';
import forum from './forum';
import profile from './profile';
import terms from './terms';
import studio from './studio';
import studioChat from './studioChat';
import soundChat from './soundChat';
import smartPreset from './smartPreset';
import studioPalette from './studioPalette';
import studioStarter from './studioStarter';
import plus from './plus';
import store from './store';
import subscription from './subscription';
import creator from './creator';
import termsNotice from './termsNotice';
import engineHealth from './engineHealth';
import dspOff from './dspOff';
import lyricsHandoff from './lyricsHandoff';
import engineUpdate from './engineUpdate';
import lighting from './lighting';
import lookStore from './lookStore';
import dress from './dress';
import plusNews from './plusNews';
import themeLines from './themeLines';
import themeShow from './themeShow';
import fluidWallpapers from './fluidWallpapers';
import bugReport from './bugReport';
import review from './review';
import announce from './announce';
import player from './player';
import genre from './genre';
import genrePop from './genrePop';
import genreRock from './genreRock';
import genreCountry from './genreCountry';
import genreUrban from './genreUrban';
import genreJazzClassical from './genreJazzClassical';
import genreElectronic from './genreElectronic';
import genreReggae from './genreReggae';
import genreLatin from './genreLatin';
import genreWorld from './genreWorld';
import troubleshoot from './troubleshoot';
import files from './files';
import libraryTags from './libraryTags';
import edit from './edit';
import scene from './scene';
import controls from './controls';
import supportNote from './supportNote';

const zhHant: Dictionary = {
  ...karaoke,
  ...karaokeScore,
  ...eq,
  ...app,
  ...appProcesses,
  ...outOfSight,
  ...look,
  ...video,
  ...library,
  ...songEq,
  ...songSound,
  ...autoEq,
  ...dsp,
  ...dspDeEsser,
  ...dspCurve,
  ...dspFootsteps,
  ...dspDynamics,
  ...dspKnobEq,
  ...dspDialogue,
  ...dspRecordedRooms,
  ...dspStageSave,
  ...ownPresets,
  ...presetShare,
  ...gamingShare,
  ...presetRating,
  ...presetCommunity,
  ...wavePreset,
  ...gaming,
  ...mic,
  ...features,
  ...remoteAudio,
  ...tour,
  ...tour24,
  ...tour26,
  ...tour27,
  ...tour31,
  ...tour32,
  ...help,
  ...helpDetails,
  ...keys,
  ...about,
  ...account,
  ...forum,
  ...profile,
  ...terms,
  ...studio,
  ...studioChat,
  ...soundChat,
  ...smartPreset,
  ...studioPalette,
  ...studioStarter,
  ...plus,
  ...store,
  ...subscription,
  ...creator,
  ...termsNotice,
  ...engineHealth,
  ...dspOff,
  ...lyricsHandoff,
  ...engineUpdate,
  ...lighting,
  ...lookStore,
  ...dress,
  ...plusNews,
  ...themeLines,
  ...themeShow,
  ...fluidWallpapers,
  ...bugReport,
  ...review,
  ...announce,
  ...player,
  ...genre,
  ...genrePop,
  ...genreRock,
  ...genreCountry,
  ...genreUrban,
  ...genreJazzClassical,
  ...genreElectronic,
  ...genreReggae,
  ...genreLatin,
  ...genreWorld,
  ...troubleshoot,
  ...files,
  ...libraryTags,
  ...edit,
  ...scene,
  ...controls,
  ...supportNote,
};

export default zhHant;
