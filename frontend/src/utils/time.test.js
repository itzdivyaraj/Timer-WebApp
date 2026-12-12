import assert from "node:assert/strict";
import test from "node:test";

import {
  STEP_OPTIONS,
  clampPendingMinutes,
  formatHours,
  formatStepLabel,
  getTodayDDMMYYYY,
  validateDDMMYYYY,
} from "./time.js";

test("formatHours strips trailing .0 cleanly", () => {
  assert.equal(formatHours(0), "0h");
  assert.equal(formatHours(30), "0.5h");
  assert.equal(formatHours(60), "1h");
  assert.equal(formatHours(90), "1.5h");
  assert.equal(formatHours(270), "4.5h");
  assert.equal(formatHours(1440), "24h");
});

test("formatStepLabel and STEP_OPTIONS range 30 mins to 23h", () => {
  assert.equal(formatStepLabel(30), "30 mins");
  assert.equal(formatStepLabel(60), "1h");
  assert.equal(formatStepLabel(90), "1.5h");
  assert.equal(STEP_OPTIONS[0].value, 30);
  assert.equal(STEP_OPTIONS[0].label, "30 mins");
  assert.equal(STEP_OPTIONS[STEP_OPTIONS.length - 1].value, 1380);
  assert.equal(STEP_OPTIONS[STEP_OPTIONS.length - 1].label, "23h");
});

test("clampPendingMinutes enforces 0..1440 bounds", () => {
  assert.equal(clampPendingMinutes(-30), 0);
  assert.equal(clampPendingMinutes(1500), 1440);
  assert.equal(clampPendingMinutes(90), 90);
});

test("validateDDMMYYYY rejects invalid calendar and future dates", () => {
  const fixedNow = new Date(2026, 11, 12); // 12-12-2026
  assert.equal(getTodayDDMMYYYY(fixedNow), "12-12-2026");
  assert.equal(validateDDMMYYYY("12-12-2026", fixedNow).valid, true);
  assert.equal(validateDDMMYYYY("01-01-2026", fixedNow).valid, true);
  assert.equal(validateDDMMYYYY("31-02-2026", fixedNow).valid, false);
  assert.equal(validateDDMMYYYY("13-12-2026", fixedNow).valid, false);
  assert.equal(validateDDMMYYYY("2026-12-12", fixedNow).valid, false);
});
