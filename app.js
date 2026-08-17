const storage = require('./utils/storage')

App({
  globalData: {
    appName: 'GTO教科书',
    schemaVersion: 1
  },

  onLaunch() {
    storage.ensureInitialized()
  }
})
