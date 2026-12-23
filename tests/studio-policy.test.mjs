import assert from "node:assert/strict";
import test from "node:test";
import { studioRoute } from "../scripts/phase2/studio-policy.mjs";

test("studio routing policy v1 matches the specialist's confirmed table", () => {
  assert.equal(studioRoute([]), "pass");
  assert.equal(studioRoute(["depth:fail"]), "needs-review");
  assert.equal(studioRoute(["extra-channels:fail"]), "needs-review");
  assert.equal(studioRoute(["extra-channels:fail", "icc:warn"]), "fail");
  for (const code of ["format:fail", "colour:fail", "icc:fail", "resolution:fail", "geometry:fail"])
    assert.equal(studioRoute([code]), "fail");
  assert.equal(studioRoute(["icc:warn"]), "needs-review");
  assert.equal(studioRoute(["compression:warn"]), "needs-review");
  assert.equal(studioRoute(["inspection:invalid-file"]), "fail");
  assert.equal(studioRoute(["inspection:unsupported-format"]), "fail");
  assert.throws(() => studioRoute(["unknown:code"]));
});
