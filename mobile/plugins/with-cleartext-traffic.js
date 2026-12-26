/**
 * Config plugin: allow cleartext HTTP traffic on Android.
 *
 * Needed for local development where the API runs on http://10.0.2.2:3000
 * (non-TLS). Android API 28+ blocks cleartext traffic by default.
 *
 * In production the API is served over HTTPS, so this is dev-only.
 */
const { withAndroidManifest } = require('@expo/config-plugins');

function withCleartextTraffic(config) {
  return withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application[0];
    if (application && application.$) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return modConfig;
  });
}

module.exports = withCleartextTraffic;