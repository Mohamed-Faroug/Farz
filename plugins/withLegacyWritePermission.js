const { withAndroidManifest } = require("expo/config-plugins");

module.exports = config => withAndroidManifest(config, project => {
  const manifest = project.modResults.manifest;
  const permissions = manifest["uses-permission"] ??= [];
  const name = "android.permission.WRITE_EXTERNAL_STORAGE";
  const permission = permissions.find(entry => entry.$["android:name"] === name);
  manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
  // SDK 54's legacy MediaLibrary API checks WRITE alongside READ through API 32.
  const attributes = { "android:name": name, "android:maxSdkVersion": "32", "tools:node": "replace" };
  if (permission) Object.assign(permission.$, attributes);
  else permissions.push({ $: attributes });
  return project;
});
