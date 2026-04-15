const assert = require("node:assert/strict");
const { analyzeProfile } = require("../src/financeEngine");
const { SCENARIO_PRESETS } = require("../src/content");

function nearlyEqual(actual, expected, tolerance = 1) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

function runScenarioChecks() {
  const campus = analyzeProfile(SCENARIO_PRESETS.find((item) => item.key === "campus").values);
  assert.equal(campus.residency.status, "nonresident");
  assert.equal(campus.ficaExempt, true);
  nearlyEqual(campus.standardDeduction, 16100, 0.1);
  nearlyEqual(campus.federalTax, 2056, 0.1);
  nearlyEqual(campus.ficaTotal, 0, 0.1);
  nearlyEqual(campus.annualTakeHome, 33244, 0.1);

  const opt = analyzeProfile(SCENARIO_PRESETS.find((item) => item.key === "opt").values);
  assert.equal(opt.residency.status, "resident");
  assert.equal(opt.ficaExempt, false);
  nearlyEqual(opt.socialSecurity, 4836, 1);
  nearlyEqual(opt.medicareBase, 1131, 1);
  nearlyEqual(opt.federalTax, 7366.4, 2);
  nearlyEqual(opt.stateTax, 5167.5, 1);
  nearlyEqual(opt.annualTakeHome, 55119.1, 2);

  const family = analyzeProfile(SCENARIO_PRESETS.find((item) => item.key === "family").values);
  assert.equal(family.filingStatus, "marriedJoint");
  nearlyEqual(family.standardDeduction, 32200, 0.1);
  nearlyEqual(family.federalTax, 8840, 2);
  nearlyEqual(family.stateTax, 6039, 2);
  nearlyEqual(family.ficaTotal, 9027, 2);
  nearlyEqual(family.annualTakeHome, 86094, 2);

  const nonIndia = analyzeProfile({
    ...SCENARIO_PRESETS.find((item) => item.key === "campus").values,
    homeCountry: "Brazil",
  });
  nearlyEqual(nonIndia.standardDeduction, 0, 0.1);
  nearlyEqual(nonIndia.federalTax, 3988, 0.1);

  const highIncome = analyzeProfile({
    ...SCENARIO_PRESETS.find((item) => item.key === "opt").values,
    wages: "260000",
    taxResidencyMode: "resident",
    visaType: "other",
    yearsInUS: "7",
    filingStatus: "single",
    taxableScholarship: "0",
    otherIncome: "0",
    retirement401k: "24500",
    stateTaxRate: "0",
    hsaEligible: "yes",
    hsaCoverage: "self",
    hsaContribution: "4400",
    tradIra: "0",
    rothIra: "0",
  });
  assert.ok(highIncome.additionalMedicare > 0, "Additional Medicare should apply above threshold");
  assert.ok(highIncome.socialSecurity <= 11439, "Social Security should cap at wage base");
}

runScenarioChecks();
console.log("Scenario verification passed.");
