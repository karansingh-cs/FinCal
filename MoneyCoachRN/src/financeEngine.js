const DATA_FRESHNESS = "April 14, 2026";

const FEDERAL_DATA_2026 = {
  single: {
    label: "Single",
    standardDeduction: 16100,
    brackets: [
      [12400, 0.1],
      [50400, 0.12],
      [105700, 0.22],
      [201775, 0.24],
      [256225, 0.32],
      [640600, 0.35],
      [Infinity, 0.37],
    ],
  },
  marriedJoint: {
    label: "Married Filing Jointly",
    standardDeduction: 32200,
    brackets: [
      [24800, 0.1],
      [100800, 0.12],
      [211400, 0.22],
      [403550, 0.24],
      [512450, 0.32],
      [768700, 0.35],
      [Infinity, 0.37],
    ],
  },
  marriedSeparate: {
    label: "Married Filing Separately",
    standardDeduction: 16100,
    brackets: [
      [12400, 0.1],
      [50400, 0.12],
      [105700, 0.22],
      [201775, 0.24],
      [256225, 0.32],
      [384350, 0.35],
      [Infinity, 0.37],
    ],
  },
  hoh: {
    label: "Head of Household",
    standardDeduction: 24150,
    brackets: [
      [17700, 0.1],
      [67450, 0.12],
      [105700, 0.22],
      [201750, 0.24],
      [256200, 0.32],
      [640600, 0.35],
      [Infinity, 0.37],
    ],
  },
};

const LIMITS_2026 = {
  retirement401k: 24500,
  ira: 7500,
  hsaSelf: 4400,
  hsaFamily: 8750,
};

const FICA_2026 = {
  socialSecurityRate: 0.062,
  socialSecurityWageBase: 184500,
  medicareRate: 0.0145,
  additionalMedicareRate: 0.009,
  additionalMedicareThresholds: {
    single: 200000,
    marriedJoint: 250000,
    marriedSeparate: 125000,
    hoh: 200000,
  },
};

const NO_INCOME_TAX_STATES = new Set([
  "AK",
  "FL",
  "NV",
  "NH",
  "SD",
  "TN",
  "TX",
  "WA",
  "WY",
]);

const EXEMPT_VISA_TYPES = new Set(["f1", "j1", "m1", "q1"]);

const STATES = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
];

function money(value) {
  const cleaned = String(value ?? "").replace(/[^0-9.-]/g, "");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function whole(value) {
  return Math.max(0, Math.round(value || 0));
}

function currency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function percent(value, digits = 1) {
  return `${((Number.isFinite(value) ? value : 0) * 100).toFixed(digits)}%`;
}

function calcBracketTax(income, filingStatus) {
  const brackets = FEDERAL_DATA_2026[filingStatus]?.brackets || FEDERAL_DATA_2026.single.brackets;
  let tax = 0;
  let previous = 0;

  for (const [limit, rate] of brackets) {
    if (income <= previous) break;
    tax += (Math.min(income, limit) - previous) * rate;
    previous = limit;
  }

  return tax;
}

function getMarginalRate(taxableIncome, filingStatus) {
  const brackets = FEDERAL_DATA_2026[filingStatus]?.brackets || FEDERAL_DATA_2026.single.brackets;
  let marginal = 0;
  let previous = 0;

  for (const [limit, rate] of brackets) {
    if (taxableIncome > previous) {
      marginal = rate;
      previous = limit;
    }
  }

  return marginal;
}

function resolveResidency(form) {
  if (form.taxResidencyMode === "resident") {
    return {
      status: "resident",
      title: "Resident estimate",
      note: "You manually chose resident tax treatment for planning.",
    };
  }

  if (form.taxResidencyMode === "nonresident") {
    return {
      status: "nonresident",
      title: "Nonresident estimate",
      note: "You manually chose nonresident tax treatment for planning.",
    };
  }

  const yearsInUS = Math.max(0, Number.parseInt(form.yearsInUS, 10) || 0);

  if (EXEMPT_VISA_TYPES.has(String(form.visaType).toLowerCase()) && yearsInUS < 5) {
    return {
      status: "nonresident",
      title: "Likely nonresident alien",
      note: "F/J/M/Q students usually exclude their first 5 calendar years for the substantial presence test.",
    };
  }

  return {
    status: "resident",
    title: "Resident-style estimate",
    note: "After the exempt-student period, many students begin counting days toward the substantial presence test.",
  };
}

function getAllowedFilingStatuses(residencyStatus) {
  if (residencyStatus === "nonresident") {
    return [
      ["single", FEDERAL_DATA_2026.single.label],
      ["marriedSeparate", FEDERAL_DATA_2026.marriedSeparate.label],
    ];
  }

  return [
    ["single", FEDERAL_DATA_2026.single.label],
    ["marriedJoint", FEDERAL_DATA_2026.marriedJoint.label],
    ["marriedSeparate", FEDERAL_DATA_2026.marriedSeparate.label],
    ["hoh", FEDERAL_DATA_2026.hoh.label],
  ];
}

function getStandardDeduction(form, residency, filingStatus) {
  const country = String(form.homeCountry || "").trim().toLowerCase();

  if (residency.status === "resident") {
    return FEDERAL_DATA_2026[filingStatus]?.standardDeduction || FEDERAL_DATA_2026.single.standardDeduction;
  }

  if (country === "india" && (filingStatus === "single" || filingStatus === "marriedSeparate")) {
    return FEDERAL_DATA_2026[filingStatus].standardDeduction;
  }

  return 0;
}

function futureValueOfMonthly(monthly, annualRate, years) {
  if (monthly <= 0 || years <= 0) return 0;
  const monthlyRate = annualRate / 12;
  const months = years * 12;
  if (monthlyRate === 0) return monthly * months;
  return monthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
}

function estimateDebtMonths(balance, apr, monthlyPayment) {
  if (balance <= 0) return 0;
  if (monthlyPayment <= 0) return Infinity;
  const monthlyRate = apr / 100 / 12;
  if (monthlyRate <= 0) return Math.ceil(balance / monthlyPayment);
  if (monthlyPayment <= balance * monthlyRate) return Infinity;
  return Math.ceil(-Math.log(1 - (balance * monthlyRate) / monthlyPayment) / Math.log(1 + monthlyRate));
}

function buildWealthChecklist(result) {
  const steps = [
    {
      title: "Starter buffer",
      description: "Keep at least $1,000 to avoid turning every surprise into new debt.",
      done: result.cashSavings >= 1000,
    },
    {
      title: "Full employer match",
      description: "Contribute enough to get every available employer match dollar.",
      done: result.annualMatchOpportunity <= 0 || result.annual401k >= result.minimumMatchContribution,
    },
    {
      title: "Pay off high-interest cards",
      description: "Anything around 18%+ APR usually beats investing as a next priority.",
      done: result.creditCardDebt <= 0,
    },
    {
      title: "3-6 month emergency fund",
      description: "Aim for 3 months first, then stretch to 6 if your income is unstable.",
      done: result.cashSavings >= result.emergencyTarget,
    },
    {
      title: "Tax-advantaged investing",
      description: "Use HSA, Roth IRA, or pre-tax retirement accounts before plain taxable investing.",
      done: result.annual401k + result.annualHsa + result.annualTradIra + result.annualRothIra > 0,
    },
    {
      title: "Low-cost index fund mindset",
      description: "Mainstream long-term advice favors diversified, low-fee funds over speculation.",
      done: false,
    },
  ];

  return steps;
}

function buildInsights(result) {
  const priorities = [];
  const warnings = [];
  const basics = [];

  if (result.ficaExempt && result.wages > 0) {
    priorities.push({
      tone: "success",
      title: "Check that payroll did not withhold FICA by mistake",
      detail: `This estimate assumes ${currency(0)} of Social Security and Medicare because early-year F/J/M/Q students are often exempt.`,
    });
  }

  if (result.creditCardDebt > 0) {
    priorities.push({
      tone: "danger",
      title: "Attack credit-card debt before chasing “rich” strategies",
      detail: `You have ${currency(result.creditCardDebt)} at about ${result.creditCardApr || 0}% APR. Mainstream advice usually puts this ahead of extra investing.`,
    });
  }

  if (result.cashSavings < result.emergencyTarget) {
    priorities.push({
      tone: "warning",
      title: "Build a 3-month emergency fund",
      detail: `Your 3-month target is ${currency(result.emergencyTarget)} and you currently have ${currency(result.cashSavings)}.`,
    });
  }

  if (result.annualMatchOpportunity > 0) {
    priorities.push({
      tone: "success",
      title: "Capture every employer match dollar",
      detail: `You listed up to ${currency(result.annualMatchOpportunity)} of employer match. This is usually the first investing step.`,
    });
  }

  if (result.hsaMax > 0 && result.annualHsa < result.hsaMax) {
    priorities.push({
      tone: "success",
      title: "Use the HSA if you are eligible",
      detail: `You still have ${currency(result.hsaMax - result.annualHsa)} of HSA room available for 2026.`,
    });
  }

  if (result.iraRoomRemaining > 0) {
    priorities.push({
      tone: "accent",
      title: "Keep IRA space in mind for long-term wealth",
      detail: `You still have ${currency(result.iraRoomRemaining)} of 2026 IRA room left after current contributions.`,
    });
  }

  if (result.monthlyCoreSpend > result.monthlyTakeHome && result.monthlyTakeHome > 0) {
    warnings.push("Monthly core spending is above estimated monthly take-home, so cash burn is likely.");
  }

  if (result.housingRatio > 0.35) {
    warnings.push(`Housing is about ${percent(result.housingRatio)} of monthly take-home, which makes saving harder.`);
  }

  if (!NO_INCOME_TAX_STATES.has(result.stateCode) && result.stateRate === 0) {
    warnings.push("State/local tax is set to 0%, so take-home may be overstated.");
  }

  if (result.residency.status === "nonresident") {
    basics.push("File Form 8843 each year you are an exempt student, even with no income.");
    basics.push("If you had U.S. income as a nonresident, your federal return is often Form 1040-NR.");
    basics.push("Check treaty rules before assuming scholarship, wages, or deductions are taxed the usual way.");
  } else {
    basics.push("Resident-style estimates generally align with the regular Form 1040 flow and ordinary FICA rules.");
    basics.push("Use your paystub to fine-tune state withholding and retirement contributions during the year.");
    basics.push("Mainstream long-term advice usually means steady contributions, not trying to time markets.");
  }

  return { priorities: priorities.slice(0, 5), warnings, basics };
}

function analyzeProfile(form) {
  const residency = resolveResidency(form);
  const allowedStatuses = getAllowedFilingStatuses(residency.status);
  const filingStatus = allowedStatuses.some(([value]) => value === form.filingStatus)
    ? form.filingStatus
    : allowedStatuses[0][0];

  const age = Math.max(18, Number.parseInt(form.age, 10) || 24);
  const wages = money(form.wages);
  const taxableScholarship = money(form.taxableScholarship);
  const otherIncome = money(form.otherIncome);
  const grossIncome = wages + taxableScholarship + otherIncome;

  const annual401k = Math.min(money(form.retirement401k), LIMITS_2026.retirement401k);
  const annualMatchOpportunity = money(form.employerMatchAvailable);
  const minimumMatchContribution = Math.min(annualMatchOpportunity, annual401k);
  const hsaMax = form.hsaEligible === "yes"
    ? form.hsaCoverage === "family"
      ? LIMITS_2026.hsaFamily
      : LIMITS_2026.hsaSelf
    : 0;
  const annualHsa = Math.min(money(form.hsaContribution), hsaMax);
  const annualTradIra = Math.min(money(form.tradIra), LIMITS_2026.ira);
  const annualRothIra = Math.min(money(form.rothIra), LIMITS_2026.ira);
  const currentInvestments = money(form.currentInvestments);
  const iraRoomRemaining = Math.max(0, LIMITS_2026.ira - annualTradIra - annualRothIra);

  const pretaxSavings = annual401k + annualHsa + annualTradIra;
  const standardDeduction = getStandardDeduction(form, residency, filingStatus);
  const federalTaxableIncome = Math.max(0, grossIncome - pretaxSavings - standardDeduction);
  const federalTax = calcBracketTax(federalTaxableIncome, filingStatus);
  const stateRate = Math.max(0, Math.min(15, money(form.stateTaxRate))) / 100;
  const stateTax = grossIncome * stateRate;

  const ficaExempt = residency.status === "nonresident" && EXEMPT_VISA_TYPES.has(String(form.visaType).toLowerCase());
  const socialSecurity = ficaExempt
    ? 0
    : Math.min(wages, FICA_2026.socialSecurityWageBase) * FICA_2026.socialSecurityRate;
  const medicareBase = ficaExempt ? 0 : wages * FICA_2026.medicareRate;
  const additionalMedicare = ficaExempt
    ? 0
    : Math.max(0, wages - FICA_2026.additionalMedicareThresholds[filingStatus]) * FICA_2026.additionalMedicareRate;
  const ficaTotal = socialSecurity + medicareBase + additionalMedicare;

  const totalTax = federalTax + stateTax + ficaTotal;
  const annualTakeHome = grossIncome - pretaxSavings - totalTax;
  const monthlyTakeHome = annualTakeHome / 12;

  const monthlyRent = money(form.monthlyRent);
  const monthlyEssentials = money(form.monthlyEssentials);
  const monthlyDebtPayments = money(form.monthlyDebtPayments);
  const monthlyCoreSpend = monthlyRent + monthlyEssentials + monthlyDebtPayments;
  const cashSavings = money(form.cashSavings);
  const emergencyTarget = monthlyCoreSpend * 3;
  const stretchTarget = monthlyCoreSpend * 6;
  const runwayMonths = monthlyCoreSpend > 0 ? cashSavings / monthlyCoreSpend : 0;
  const housingRatio = monthlyTakeHome > 0 ? monthlyRent / monthlyTakeHome : 0;
  const effectiveRate = grossIncome > 0 ? totalTax / grossIncome : 0;
  const monthlySurplus = monthlyTakeHome - monthlyCoreSpend;

  const creditCardDebt = money(form.creditCardDebt);
  const creditCardApr = money(form.creditCardApr);
  const studentLoans = money(form.studentLoans);
  const debtMonths = estimateDebtMonths(creditCardDebt, creditCardApr, Math.max(0, monthlyDebtPayments));

  const monthlyInvesting = (annual401k + annualHsa + annualTradIra + annualRothIra) / 12;
  const retirementProjection = currentInvestments * Math.pow(1.07, Math.max(0, 65 - age)) +
    futureValueOfMonthly(monthlyInvesting, 0.07, Math.max(0, 65 - age));

  const result = {
    age,
    filingStatus,
    residency,
    wages,
    taxableScholarship,
    otherIncome,
    grossIncome,
    annual401k,
    annualMatchOpportunity,
    minimumMatchContribution,
    annualHsa,
    hsaMax,
    annualTradIra,
    annualRothIra,
    iraRoomRemaining,
    currentInvestments,
    pretaxSavings,
    standardDeduction,
    federalTaxableIncome,
    federalTax,
    stateTax,
    stateRate,
    socialSecurity,
    medicareBase,
    additionalMedicare,
    ficaTotal,
    totalTax,
    annualTakeHome,
    monthlyTakeHome,
    monthlyRent,
    monthlyEssentials,
    monthlyDebtPayments,
    monthlyCoreSpend,
    cashSavings,
    emergencyTarget,
    stretchTarget,
    runwayMonths,
    housingRatio,
    effectiveRate,
    monthlySurplus,
    creditCardDebt,
    creditCardApr,
    studentLoans,
    debtMonths,
    ficaExempt,
    retirementProjection,
    stateCode: form.state,
    marginalRate: getMarginalRate(federalTaxableIncome, filingStatus),
  };

  result.insights = buildInsights(result);
  result.wealthChecklist = buildWealthChecklist(result);

  return result;
}

module.exports = {
  DATA_FRESHNESS,
  EXEMPT_VISA_TYPES,
  FICA_2026,
  FEDERAL_DATA_2026,
  LIMITS_2026,
  STATES,
  analyzeProfile,
  calcBracketTax,
  currency,
  getAllowedFilingStatuses,
  money,
  percent,
  resolveResidency,
  whole,
};
