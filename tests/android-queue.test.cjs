const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const ts = require("typescript");

// Run the production queue inspector with a disposable in-memory MediaStore.
const source = fs.readFileSync(require.resolve("../utils/inspectAndroidQueue.ts"), "utf8");
function inspector(assets) {
  const exports = {};
  const bridge = { androidMedia: () => ({ assetsById: async () => assets }) };
  const code = ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS });
  new Function("exports", "require", code)(exports, () => bridge);
  return exports.inspectAndroidQueue;
}

const photo = { id: "1", uri: "fixture/a", modificationTime: 1000, mediaType: "photo", fileSize: 42 };
const video = { ...photo, id: "2", uri: "fixture/b", mediaType: "video" };
test("eligible mixed selection preserves media types and bytes", async () => {
  const result = await inspector([video, photo])([photo, video]);
  assert.equal(result.issues.size, 0);
  assert.deepEqual([...result.videos], ["2"]);
  assert.equal(result.bytes, 84);
});
test("same-size replacement and undated legacy entry require a new review", async () => {
  for (const modificationTime of [undefined, 2000]) {
    const result = await inspector([photo])([{ ...photo, modificationTime }]);
    assert.equal(result.issues.get(photo.id), "changed");
  }
});
test("hidden or revoked media remains unverified", async () => {
  const result = await inspector([video])([photo, video]);
  assert.equal(result.issues.get(photo.id), "unavailable");
  assert.equal(result.bytes, 42);
});
const React = require("react");
const renderer = require("react-test-renderer");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test("checkpoint recovery, cancellation, and confirmed mixed-media deletion", async () => {
  const queue = [photo, video];
  let saved = {
    version: 3, keptPhotoIds: [], reviewedPhotoIds: [], trashQueue: queue,
    deletionPending: ["1", "2"], deletedCount: 0, freedBytesTotal: 0, lastAction: null
  };
  let visible = [photo];
  let approve = false;
  let calls = 0;
  const dependencies = {
    "@/constants/language": {localized: (_, en) => en},
    "@/constants/designSystem": {Colors: {dark: {background:"black"}, review:{mint:"green"}}},
    "@/utils/inspectAndroidQueue": {inspectAndroidQueue: items => inspector(visible)(items)},
    "@/utils/androidMedia": {androidMedia: () => ({
      async changeTrash(images, videos, mode) {
        calls++;
        assert.deepEqual(new Set(saved.deletionPending), new Set(["1", "2"]));
        assert.deepEqual(images, ["1"]);
        assert.deepEqual(videos, ["2"]);
        assert.equal(mode, null);
        return approve;
      }
    })},
    "@/storage/appStateStorage": {
      loadAppState: async () => saved,
      saveAppState: async next => { saved = next; }
    },
    "@/types/appState": {DEFAULT_APP_STATE: saved, MAX_TRASH_QUEUE_SIZE: 500},
    "react-native": {DeviceEventEmitter: {emit() {}}, Platform: {OS:"android",Version:36}, View:"view", ActivityIndicator:"loading"},
    "expo-media-library": {}, "expo-file-system/legacy": {}
  };
  const exports = {};
  const code = ts.transpile(fs.readFileSync(require.resolve("../context/AppStateContext.tsx"), "utf8"), {
    jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop:true
  });
  new Function("exports","require",code)(exports, name => dependencies[name] ?? require(name));
  let app;
  let root;
  function Probe() { app = exports.useAppState(); return null; }
  await renderer.act(async () => {
    root = renderer.create(React.createElement(exports.AppStateProvider, null, React.createElement(Probe)));
  });
  assert.deepEqual(saved.deletionPending, ["2"]);
  assert.equal(app.trashCount, 2);
  assert.equal(app.deletedCount, 0);
  await renderer.act(async () => assert.equal((await app.deleteSelectedTrash(["1","2"])).success, false));
  assert.equal(calls, 0);
  visible = queue;
  await renderer.act(async () => assert.equal((await app.deleteSelectedTrash(["1","2"])).cancelled, true));
  assert.equal(app.trashCount, 2);
  assert.deepEqual(saved.deletionPending, ["2"]);
  approve = true;
  await renderer.act(async () => assert.equal((await app.deleteSelectedTrash(["1","2"])).success, true));
  assert.equal(app.trashCount, 0);
  assert.equal(app.deletedCount, 2);
  assert.equal(calls, 2);
  await renderer.act(async () => root.unmount());
});
