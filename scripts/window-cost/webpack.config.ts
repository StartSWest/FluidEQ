/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import path from 'path';
import webpack from 'webpack';
import { merge } from 'webpack-merge';
import baseConfig from '../../.erb/configs/webpack.config.base';
import webpackPaths from '../../.erb/configs/webpack.paths';
import PUBLIC_ENV_DEFAULTS from '../../.erb/configs/public-env';
import BUILT from './built';

/**
 * Main's stand-in for a measurement, one small file the server puts in front
 * of the production window: the app's own preload, with `electron` answered
 * by the help captures' `fakeElectron.ts`.
 */
const configuration: webpack.Configuration = {
  mode: 'production',
  target: 'web',
  devtool: false,
  entry: { bridge: path.join(__dirname, 'harness', 'index.ts') },
  output: { path: BUILT, filename: '[name].js', library: { type: 'umd' } },
  resolve: {
    conditionNames: ['browser', 'import', 'module', 'default'],
    alias: {
      electron: path.join(
        webpackPaths.rootPath,
        'scripts/help-captures/harness/fakeElectron.ts',
      ),
      main: webpackPaths.srcMainPath,
    },
  },
  performance: { hints: false },
  plugins: [
    new webpack.EnvironmentPlugin({
      NODE_ENV: 'production',
      DEBUG_PROD: false,
      ...PUBLIC_ENV_DEFAULTS,
    }),
  ],
};

const merged = merge(baseConfig, configuration);
// The packaged app's own dependencies are outside its bundles; a browser has
// none of them.
merged.externals = [];

export default merged;
