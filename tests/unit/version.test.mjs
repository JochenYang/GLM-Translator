/**
 * 版本号同步守卫：manifest.json、package.json、CHANGELOG.md（最新条目）与 README 徽章必须是同一个版本。
 * Run: node --test tests/unit/version.test.mjs
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel) => readFileSync(join(root, rel), "utf8");

describe("version sync", () => {
  const manifest = JSON.parse(read("manifest.json")).version;
  const pkg = JSON.parse(read("package.json")).version;

  it("manifest and package.json carry the same version", () => {
    assert.equal(manifest, pkg);
  });

  it("CHANGELOG has an entry for that version at the top", () => {
    const changelog = read("CHANGELOG.md");
    const firstEntry = changelog.match(/^## \[([^\]]+)\] - /m);
    assert.equal(firstEntry?.[1], manifest);
  });

  it("README badge shows that version", () => {
    assert.ok(read("README.md").includes(`version-${manifest}-`));
  });

  it("the version follows semver", () => {
    assert.match(manifest, /^\d+\.\d+\.\d+$/);
  });
});
