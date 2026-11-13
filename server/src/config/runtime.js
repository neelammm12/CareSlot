/** Facts about this run that are only known once the server has booted. */
export const runtime = {
  // Using the bundled database rather than an external MONGO_URI.
  embedded: false,
  // Sample data and one-click demo accounts are enabled.
  demo: false,
};
