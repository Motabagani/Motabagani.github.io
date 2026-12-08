// Some libraries' podspecs still declare iOS 13.4 (e.g. async-storage's
// resource bundle). Xcode 27 only supports 15.0+, and the Xcode app treats the
// old value as an error ("deployment target ... is set to 13.4"). After
// `pod install`, raise every Pods target below the floor to it.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const FLOOR = '15.1';
const MARK = '# rafeeq: raise pod deployment targets';
const SNIPPET = `
    ${MARK}
    installer.pods_project.targets.each do |t|
      t.build_configurations.each do |c|
        cur = c.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if cur.nil? || Gem::Version.new(cur) < Gem::Version.new('${FLOOR}')
          c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${FLOOR}'
        end
      end
    end
`;

module.exports = function withPodsDeploymentTarget(config) {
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
