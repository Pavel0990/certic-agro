// Reanimated 4 movió su plugin de Babel a react-native-worklets.
// Tiene que ir SIEMPRE de último en la lista de plugins.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-worklets/plugin'],
  };
};
