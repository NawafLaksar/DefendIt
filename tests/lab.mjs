import test from "node:test";
import assert from "node:assert/strict";
import {
  dependencies,
  affected,
  sample,
  supported,
} from "../src/lib/defense.ts";

test("track local module imports and aliases only", () => {
  const paths = new Set([
    "src/app.ts",
    "src/lib/shop/index.tsx",
    "src/settings.ts",
  ]);
  const links = dependencies(
    {
      path: "src/app.ts",
      imports: ["./lib/shop", "@/settings.js", "react", "./lib/shop"],
    },
    paths,
  );
  assert.deepEqual(links, ["src/lib/shop/index.tsx", "src/settings.ts"]);
});
test("impact includes transitive importers once and stops on cycles", () => {
  const graph = new Map([
    ["app", ["service"]],
    ["service", ["store"]],
    ["store", ["service"]],
    ["unused", []],
  ]);
  assert.deepEqual(affected("store", graph), ["service", "app"]);
});
test("source file selection", () => {
  for (const path of Object.keys(sample)) assert.ok(supported(path));
  for (const path of [
    "notes.txt",
    "dist/app.js",
    "lib/vendor/a.ts",
    "index.min.js",
    "a.d.ts",
  ])
    assert.equal(supported(path), false);
});
const origin = process.env.DEFENDIT_TEST_ORIGIN;
async function request(path, body) {
  return fetch(new URL("/api/" + path, origin), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
test(
  "sample parses without GitHub and exposes real source lines",
  { skip: !origin },
  async () => {
    const response = await request("source", { sample: true });
    assert.equal(response.status, 200);
    const { modules } = await response.json();
    const first = modules.find((m) => m.path === "booking.ts");
    assert.deepEqual(first.imports, ["./reservations", "./pricing"]);
    assert.deepEqual(
      first.facts.filter((f) => f.kind === "guard").map((f) => f.line),
      [5, 6],
    );
  },
);
test(
  "invalid project and source requests fail before fetching",
  { skip: !origin },
  async () => {
    assert.equal(
      (await request("projects", { repoUrl: "https://example.org/a/b" }))
        .status,
      400,
    );
    assert.equal(
      (
        await request("source", {
          owner: "a",
          repo: "b",
          path: "test.ts",
          sha: "invalid",
        })
      ).status,
      400,
    );
  },
);
