'use strict';

function extractString(source, key) {
  const re = new RegExp(`${key}\\s*:\\s*"([^"]+)"`);
  const match = String(source || '').match(re);
  return match ? match[1] : '';
}

function extractBuildMarker(read) {
  const source = read('src/version.js');
  const version = extractString(source, 'VERSION');
  const clientVersion = extractString(source, 'CLIENT_VERSION');
  if (!version || !clientVersion) {
    throw new Error('active build marker must define VERSION and CLIENT_VERSION');
  }
  return { version, clientVersion, source };
}

function assertCurrentBuild(read, assert, options = {}) {
  const marker = extractBuildMarker(read);
  const build = options.buildSource || read('js/config/config-build.js');
  const manifest = options.manifest || null;

  assert(build.includes(`"${marker.version}"`) || build.includes(`'${marker.version}'`) || /buildMarker\.VERSION/.test(build), `config-build must derive or expose active VERSION ${marker.version}`);
  assert(build.includes(`"${marker.clientVersion}"`) || build.includes(`'${marker.clientVersion}'`) || /buildMarker\.CLIENT_VERSION/.test(build), `config-build must derive or expose active CLIENT_VERSION ${marker.clientVersion}`);

  if (manifest) {
    assert(manifest.version === marker.version, `loader manifest version must match active VERSION ${marker.version}`);
    assert(manifest.clientVersion === marker.clientVersion, `loader manifest clientVersion must match active CLIENT_VERSION ${marker.clientVersion}`);
  }

  if (options.loaderSource) {
    assert(options.loaderSource.includes(`version: "${marker.version}"`), `loader manifest source must include active VERSION ${marker.version}`);
    assert(options.loaderSource.includes(`clientVersion: "${marker.clientVersion}"`), `loader manifest source must include active CLIENT_VERSION ${marker.clientVersion}`);
  }

  if (options.runtimeHtml) {
    assert(options.runtimeHtml.includes(`?v=${marker.clientVersion}`), `runtime diagnostics page must cache-bust with active CLIENT_VERSION ${marker.clientVersion}`);
  }

  return marker;
}

module.exports = { extractString, extractBuildMarker, assertCurrentBuild };
