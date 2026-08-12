// Dynamic config: app.json stays the source of truth for local development; deploy
// targets override the pieces that differ via env vars set at export/build time.
//   GROUNDWORK_API_URL      native builds -> extra.apiBaseUrl (EAS sets it in eas.json)
//   GROUNDWORK_WEB_API_URL  web export    -> extra.webApiBaseUrl
//   GROUNDWORK_WEB_BASE_URL web export    -> experiments.baseUrl (GitHub Pages subpath)
module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    ...(process.env.GROUNDWORK_API_URL ? { apiBaseUrl: process.env.GROUNDWORK_API_URL } : {}),
    ...(process.env.GROUNDWORK_WEB_API_URL
      ? { webApiBaseUrl: process.env.GROUNDWORK_WEB_API_URL }
      : {}),
  },
  experiments: {
    ...(config.experiments ?? {}),
    ...(process.env.GROUNDWORK_WEB_BASE_URL
      ? { baseUrl: process.env.GROUNDWORK_WEB_BASE_URL }
      : {}),
  },
});
