/**
 * app.json stays the real config. With HAUS_TEST=1 only the dollhouse is
 * built (routes from haus-test/), as one small page for the fun test.
 */
module.exports = ({ config }) => {
  if (!process.env.HAUS_TEST) return config;
  return {
    ...config,
    name: 'Spukhotel Nachtruh',
    web: { ...config.web, output: 'single' },
    plugins: config.plugins.map(p => (p === 'expo-router' ? ['expo-router', { root: './haus-test' }] : p)),
    experiments: { ...config.experiments, typedRoutes: false },
  };
};
