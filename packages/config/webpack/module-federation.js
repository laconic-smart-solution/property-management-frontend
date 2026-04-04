/**
 * Shared `react` / `react-dom` options for Module Federation.
 * Use `eager: true` on the host so the entry chunk can sync-import JSX runtime.
 */
function moduleFederationSharedReact() {
  return {
    react: {
      singleton: true,
      requiredVersion: "^19.0.0",
      eager: true,
    },
    "react-dom": {
      singleton: true,
      requiredVersion: "^19.0.0",
      eager: true,
    },
  };
}

module.exports = { moduleFederationSharedReact };
