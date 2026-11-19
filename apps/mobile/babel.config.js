module.exports = function (api) {
  api.cache(true);
  // babel-preset-expo wires up React Native + expo-router (SDK 50+ needs no
  // separate router plugin).
  return {
    presets: ["babel-preset-expo"],
  };
};
