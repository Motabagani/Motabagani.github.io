// Xcode's "User Script Sandboxing" blocks the CocoaPods resource-copy phase
// from writing into ios/Pods ("Sandbox: bash deny file-write-create"), which
// fails Run and Archive in Xcode. Turn it off for every build configuration so
// a regenerated ios/ (expo prebuild) keeps building.
const { withXcodeProject } = require('expo/config-plugins');

module.exports = function withNoScriptSandbox(config) {
  return withXcodeProject(config, (cfg) => {
    const configs = cfg.modResults.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configs)) {
      const bs = configs[key] && configs[key].buildSettings;
      if (bs) bs.ENABLE_USER_SCRIPT_SANDBOXING = 'NO';
    }
    return cfg;
  });
};
