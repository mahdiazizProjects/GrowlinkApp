// The app shares code with the website from ../shared. Metro must see that folder, and every
// package import (including ones made from ../shared) must resolve to THIS app's node_modules,
// otherwise two copies of React or Amplify end up in the bundle.
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const repoRoot = path.resolve(projectRoot, '..')

const config = getDefaultConfig(projectRoot)
config.watchFolders = [path.join(repoRoot, 'shared')]
config.resolver.nodeModulesPaths = [path.join(projectRoot, 'node_modules')]
config.resolver.disableHierarchicalLookup = true

module.exports = config
