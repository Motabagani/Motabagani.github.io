// The PDF generator and document signing are shared with the website: the app
// imports them straight from ../src/rafeeq (lib/pdf.js, lib/docsign.js) so the
// two can never drift. Metro has to watch that folder, and the website's
// node_modules that its imports (jspdf, qrcode-generator) resolve from.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const site = path.resolve(__dirname, '..');
config.watchFolders = [...(config.watchFolders || []), path.join(site, 'src/rafeeq'), path.join(site, 'node_modules')];
module.exports = config;
