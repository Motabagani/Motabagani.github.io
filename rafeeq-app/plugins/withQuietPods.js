// Xcode lists a couple of hundred warnings from third-party pods (Expo modules,
// React Native): deprecations and Swift concurrency notes we can't fix and
// that get rewritten on every `pod install`. Silence them for Pods targets
// only, so the Rafeeq target's own warnings stay visible.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MARK = '# rafeeq: silence warnings in pods';
const SNIPPET = `
    ${MARK}
    installer.pods_project.targets.each do |t|
      t.build_configurations.each do |c|
        c.build_settings['GCC_WARN_INHIBIT_ALL_WARNINGS'] = 'YES'
        c.build_settings['SWIFT_SUPPRESS_WARNINGS'] = 'YES'
        c.build_settings['CLANG_WARN_DOCUMENTATION_COMMENTS'] = 'NO'
      end
    end
`;

module.exports = function withQuietPods(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let src = fs.readFileSync(file, 'utf8');
      if (!src.includes(MARK)) {
        src = src.replace(/post_install do \|installer\|\n/, (m) => m + SNIPPET);
        fs.writeFileSync(file, src);
      }
      return cfg;
    },
  ]);
};
