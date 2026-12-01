import test from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/lib/domain";
import { cloudErrorMessage, decideCloudSync, readCloudMeta } from "../src/lib/cloud-sync";

const base = initialState();
const changed = { ...base, revision: base.revision + 1 };
const remote = { cloudRevision: 5, state: base };

test("first signed-in device uploads its scoped local records", () => {
  assert.equal(decideCloudSync(base, null, null), "upload");
  assert.equal(decideCloudSync(null, null, null), "synced");
});
test("fresh device downloads account snapshot; unchanged device is synchronized", () => {
  assert.equal(decideCloudSync(null, remote, null), "download");
  assert.equal(decideCloudSync(base, remote, { cloudRevision: 5, localRevision: base.revision }), "synced");
});
test("local edits upload by CAS only when cloud version matches", () => {
  assert.equal(decideCloudSync(changed, remote, { cloudRevision: 5, localRevision: base.revision }), "upload");
});
test("diverged devices are never silently overwritten", () => {
  assert.equal(decideCloudSync(changed, { cloudRevision: 6, state: base }, { cloudRevision: 5, localRevision: base.revision }), "conflict");
  assert.equal(decideCloudSync(base, null, { cloudRevision: 5, localRevision: base.revision }), "conflict");
  assert.equal(decideCloudSync(base, remote, null), "synced");
});
test("local metadata is account-agnostic input validated before use", () => {
  assert.equal(readCloudMeta('{"cloudRevision":5,"localRevision":1}')?.cloudRevision, 5);
  assert.equal(readCloudMeta('{"cloudRevision":-4,"localRevision":1}'), null);
  assert.equal(readCloudMeta("{broken"), null);
});

test("structured Supabase RPC errors retain conflict classification", () => {
  assert.match(cloudErrorMessage({ code: "P0001", message: "JFS_SYNC_CONFLICT" }), /版本不同/);
  assert.match(cloudErrorMessage({ code: "23505", message: "duplicate key" }), /版本不同/);
  assert.match(cloudErrorMessage(new Error("JFS_SYNC_CONFLICT")), /版本不同/);
});
test("structured PostgREST missing-schema errors are not classified as offline", () => {
  assert.match(cloudErrorMessage({ code: "PGRST202", message: "Could not find the function" }), /資料庫尚未/);
  assert.match(cloudErrorMessage({ code: "PGRST205", message: "Could not find the table" }), /資料庫尚未/);
  assert.match(cloudErrorMessage({ message: "relation does not exist" }), /資料庫尚未/);
});
test("unknown sync errors use a safe generic message", () => {
  assert.match(cloudErrorMessage({ message: "private diagnostic" }), /暫時無法連上雲端/);
  assert.doesNotMatch(cloudErrorMessage({ message: "private diagnostic" }), /private diagnostic/);
  assert.match(cloudErrorMessage(null), /暫時無法連上雲端/);
});
