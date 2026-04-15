import { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

const {
  DATA_FRESHNESS,
  FEDERAL_DATA_2026,
  FICA_2026,
  LIMITS_2026,
  STATES,
  analyzeProfile,
  currency,
  getAllowedFilingStatuses,
  percent,
  resolveResidency,
} = require("./src/financeEngine");
const {
  FIELD_HELP,
  LEARNING_SECTIONS,
  SCENARIO_PRESETS,
  SIMPLE_CHECKLIST,
} = require("./src/content");

const INITIAL_FORM = {
  firstName: "",
  age: "24",
  homeCountry: "India",
  state: "TX",
  visaType: "f1",
  yearsInUS: "1",
  taxResidencyMode: "auto",
  filingStatus: "single",
  wages: "",
  taxableScholarship: "",
  otherIncome: "",
  stateTaxRate: "",
  monthlyRent: "",
  monthlyEssentials: "",
  monthlyDebtPayments: "",
  cashSavings: "",
  creditCardDebt: "",
  creditCardApr: "",
  studentLoans: "",
  retirement401k: "",
  employerMatchAvailable: "",
  hsaEligible: "no",
  hsaCoverage: "self",
  hsaContribution: "",
  rothIra: "",
  tradIra: "",
  currentInvestments: "",
  biggestGoal: "",
};

const COLORS = {
  bg: "#F4F7FB",
  card: "#FFFFFF",
  border: "#D9E3EE",
  text: "#102033",
  muted: "#5C6C7F",
  accent: "#0B5FFF",
  accentSoft: "#EAF0FF",
  success: "#0C8B61",
  successSoft: "#E9FBF3",
  warning: "#A96200",
  warningSoft: "#FFF4E7",
  danger: "#C22F46",
  dangerSoft: "#FFF1F4",
  shadow: "#0A2440",
  soft: "#EEF4FA",
};

function getTonePalette(tone) {
  switch (tone) {
    case "success":
      return { bg: COLORS.successSoft, fg: COLORS.success };
    case "warning":
      return { bg: COLORS.warningSoft, fg: COLORS.warning };
    case "danger":
      return { bg: COLORS.dangerSoft, fg: COLORS.danger };
    default:
      return { bg: COLORS.accentSoft, fg: COLORS.accent };
  }
}

function HelpButton({ topic, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress(FIELD_HELP[topic])}
      style={styles.helpButton}
    >
      <Ionicons name="information-circle-outline" size={18} color={COLORS.accent} />
    </Pressable>
  );
}

function Field({ label, topic, hint, children, onHelp }) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldHeader}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {topic ? <HelpButton topic={topic} onPress={onHelp} /> : null}
      </View>
      {children}
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

function Card({ title, subtitle, icon, children, right }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleWrap}>
          <View style={styles.cardIcon}>
            <Ionicons name={icon} size={18} color={COLORS.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{title}</Text>
            {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
          </View>
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

function Pill({ label, tone = "accent" }) {
  const palette = getTonePalette(tone);
  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.pillText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

function TextField({ value, onChangeText, placeholder = "", keyboardType = "default" }) {
  return (
    <TextInput
      style={styles.textInput}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      keyboardType={keyboardType}
      placeholderTextColor="#93A3B7"
      autoCorrect={false}
      autoCapitalize="words"
    />
  );
}

function MoneyField({ value, onChangeText, placeholder = "0" }) {
  return (
    <View style={styles.inputShell}>
      <Text style={styles.inputPrefix}>$</Text>
      <TextInput
        style={styles.inputWithAdornment}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType="numeric"
        placeholderTextColor="#93A3B7"
      />
    </View>
  );
}

function PercentField({ value, onChangeText, placeholder = "0" }) {
  return (
    <View style={styles.inputShell}>
      <TextInput
        style={[styles.inputWithAdornment, { paddingLeft: 16 }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType="numeric"
        placeholderTextColor="#93A3B7"
      />
      <Text style={styles.inputSuffix}>%</Text>
    </View>
  );
}

function PickerField({ selectedValue, onValueChange, items }) {
  return (
    <View style={styles.pickerShell}>
      <Picker selectedValue={selectedValue} onValueChange={onValueChange}>
        {items.map(([value, label]) => (
          <Picker.Item key={value} value={value} label={label} />
        ))}
      </Picker>
    </View>
  );
}

function Metric({ label, value, icon }) {
  return (
    <View style={styles.metric}>
      <View style={styles.metricIcon}>
        <MaterialCommunityIcons name={icon} size={20} color={COLORS.accent} />
      </View>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function ActionRow({ title, detail, tone }) {
  const palette = getTonePalette(tone);
  return (
    <View style={[styles.actionRow, { backgroundColor: palette.bg }]}>
      <View style={[styles.actionDot, { backgroundColor: palette.fg }]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.actionTitle, { color: palette.fg }]}>{title}</Text>
        <Text style={styles.actionText}>{detail}</Text>
      </View>
    </View>
  );
}

export default function App() {
  const { width } = useWindowDimensions();
  const [form, setForm] = useState(INITIAL_FORM);
  const [result, setResult] = useState(analyzeProfile(INITIAL_FORM));
  const [help, setHelp] = useState(null);

  const isWide = width >= 900;
  const residencyPreview = resolveResidency(form);
  const allowedStatuses = useMemo(
    () => getAllowedFilingStatuses(residencyPreview.status),
    [residencyPreview.status]
  );

  const setField = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));

  const analyzeNow = () => {
    const next = analyzeProfile(form);
    setResult(next);
  };

  const loadScenario = (values) => {
    setForm(values);
    setResult(analyzeProfile(values));
  };

  const resetAll = () => {
    setForm(INITIAL_FORM);
    setResult(analyzeProfile(INITIAL_FORM));
  };

  const exportPdf = async () => {
    const stateName = STATES.find(([code]) => code === form.state)?.[1] || form.state;
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif; padding: 28px; color: #102033; }
            h1 { font-size: 28px; margin-bottom: 8px; }
            h2 { font-size: 18px; margin-top: 28px; }
            .sub { color: #5C6C7F; margin-bottom: 16px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
            .box { background: #F8FBFF; border: 1px solid #D9E3EE; border-radius: 14px; padding: 14px; }
            .value { font-size: 24px; font-weight: 700; margin-top: 6px; }
            .label { color: #5C6C7F; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
            .action { background: #EEF4FA; border-radius: 14px; padding: 14px; margin: 10px 0; }
            .warning { background: #FFF4E7; color: #A96200; border-radius: 14px; padding: 14px; margin-top: 14px; }
            li { margin-bottom: 8px; }
          </style>
        </head>
        <body>
          <h1>FinCal Student Plan</h1>
          <div class="sub">${form.firstName || "Student"} · ${stateName} · Federal data verified ${DATA_FRESHNESS}</div>
          <div class="grid">
            <div class="box"><div class="label">Annual take-home</div><div class="value">${currency(result.annualTakeHome)}</div></div>
            <div class="box"><div class="label">Monthly net</div><div class="value">${currency(result.monthlyTakeHome)}</div></div>
            <div class="box"><div class="label">Federal tax</div><div class="value">${currency(result.federalTax)}</div></div>
            <div class="box"><div class="label">FICA</div><div class="value">${currency(result.ficaTotal)}</div></div>
          </div>
          <h2>Mainstream next steps</h2>
          ${result.insights.priorities.map((item) => `<div class="action"><strong>${item.title}</strong><br />${item.detail}</div>`).join("")}
          ${result.insights.warnings.length ? `<div class="warning">${result.insights.warnings.map((item) => `• ${item}`).join("<br />")}</div>` : ""}
          <h2>Checklist</h2>
          <ul>${result.wealthChecklist.map((item) => `<li>${item.title}: ${item.description}</li>`).join("")}</ul>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Share FinCal Student Plan" });
      } else {
        Alert.alert("PDF created", "Your summary was generated on-device.");
      }
    } catch (error) {
      Alert.alert("Export failed", "Please try again.");
    }
  };

  const twoColumn = isWide ? styles.gridTwoWide : styles.gridTwo;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.heroPills}>
              <Pill label="Simple" />
              <Pill label="Mainstream advice" tone="success" />
              <Pill label={`Tax data: ${DATA_FRESHNESS}`} tone="warning" />
            </View>
            <Text style={styles.heroTitle}>FinCal Student</Text>
            <Text style={styles.heroSubtitle}>
              A teaching-first money app for international students: learn what each term means,
              understand take-home pay, avoid common debt mistakes, and build long-term wealth the boring,
              mainstream way.
            </Text>
            <View style={styles.heroButtonRow}>
              <Pressable style={styles.primaryButton} onPress={analyzeNow}>
                <Ionicons name="sparkles-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>Update plan</Text>
              </Pressable>
              <Pressable style={styles.secondaryButton} onPress={resetAll}>
                <Text style={styles.secondaryButtonText}>Reset</Text>
              </Pressable>
            </View>
          </View>

          <Card
            title="Try a life scenario"
            subtitle="Use these to check common student situations and confirm the calculator behaves well."
            icon="shuffle-outline"
          >
            <View style={styles.scenarioList}>
              {SCENARIO_PRESETS.map((scenario) => (
                <Pressable key={scenario.key} style={styles.scenarioCard} onPress={() => loadScenario(scenario.values)}>
                  <Text style={styles.scenarioTitle}>{scenario.label}</Text>
                  <Text style={styles.scenarioText}>{scenario.description}</Text>
                </Pressable>
              ))}
            </View>
          </Card>

          <Card
            title="Tax and identity setup"
            subtitle="Use the info icons whenever a word feels confusing."
            icon="globe-outline"
            right={<Pill label={residencyPreview.title} tone="accent" />}
          >
            <View style={twoColumn}>
              <View style={styles.column}>
                <Field label="First name" onHelp={setHelp}>
                  <TextField value={form.firstName} onChangeText={setField("firstName")} placeholder="Aarav" />
                </Field>
                <Field label="Age" onHelp={setHelp}>
                  <TextField value={form.age} onChangeText={setField("age")} placeholder="24" keyboardType="numeric" />
                </Field>
                <Field label="Home country" onHelp={setHelp}>
                  <TextField value={form.homeCountry} onChangeText={setField("homeCountry")} placeholder="India" />
                </Field>
                <Field label="Visa type" topic="visaType" onHelp={setHelp}>
                  <PickerField
                    selectedValue={form.visaType}
                    onValueChange={setField("visaType")}
                    items={[
                      ["f1", "F-1 Student"],
                      ["j1", "J-1 Exchange Visitor"],
                      ["m1", "M-1 Student"],
                      ["q1", "Q Exchange"],
                      ["other", "Other / verify manually"],
                    ]}
                  />
                </Field>
              </View>
              <View style={styles.column}>
                <Field label="Calendar years in the U.S." topic="yearsInUS" onHelp={setHelp}>
                  <TextField value={form.yearsInUS} onChangeText={setField("yearsInUS")} placeholder="1" keyboardType="numeric" />
                </Field>
                <Field label="Residency mode" onHelp={setHelp}>
                  <PickerField
                    selectedValue={form.taxResidencyMode}
                    onValueChange={setField("taxResidencyMode")}
                    items={[
                      ["auto", "Auto detect"],
                      ["resident", "Force resident"],
                      ["nonresident", "Force nonresident"],
                    ]}
                  />
                </Field>
                <Field label="Filing status" onHelp={setHelp}>
                  <PickerField
                    selectedValue={allowedStatuses.some(([value]) => value === form.filingStatus) ? form.filingStatus : allowedStatuses[0][0]}
                    onValueChange={setField("filingStatus")}
                    items={allowedStatuses}
                  />
                </Field>
                <Field label="U.S. state" onHelp={setHelp}>
                  <PickerField selectedValue={form.state} onValueChange={setField("state")} items={STATES} />
                </Field>
              </View>
            </View>
            <Field label="State/local tax estimate" topic="stateTaxRate" hint="Keep this simple. Use a paystub estimate if you know it." onHelp={setHelp}>
              <PercentField value={form.stateTaxRate} onChangeText={setField("stateTaxRate")} placeholder="0" />
            </Field>
          </Card>

          <Card
            title="Income and monthly life"
            subtitle="This is the core snapshot students usually need before making any money decision."
            icon="cash-outline"
          >
            <View style={twoColumn}>
              <View style={styles.column}>
                <Field label="Annual wages" onHelp={setHelp}>
                  <MoneyField value={form.wages} onChangeText={setField("wages")} placeholder="32000" />
                </Field>
                <Field label="Taxable scholarship" topic="taxableScholarship" onHelp={setHelp}>
                  <MoneyField value={form.taxableScholarship} onChangeText={setField("taxableScholarship")} placeholder="0" />
                </Field>
                <Field label="Other taxable income" onHelp={setHelp}>
                  <MoneyField value={form.otherIncome} onChangeText={setField("otherIncome")} placeholder="0" />
                </Field>
                <Field label="Monthly rent" onHelp={setHelp}>
                  <MoneyField value={form.monthlyRent} onChangeText={setField("monthlyRent")} placeholder="950" />
                </Field>
              </View>
              <View style={styles.column}>
                <Field label="Monthly essentials" onHelp={setHelp}>
                  <MoneyField value={form.monthlyEssentials} onChangeText={setField("monthlyEssentials")} placeholder="650" />
                </Field>
                <Field label="Monthly debt payments" onHelp={setHelp}>
                  <MoneyField value={form.monthlyDebtPayments} onChangeText={setField("monthlyDebtPayments")} placeholder="75" />
                </Field>
                <Field label="Cash savings" topic="emergencyFund" onHelp={setHelp}>
                  <MoneyField value={form.cashSavings} onChangeText={setField("cashSavings")} placeholder="2400" />
                </Field>
                <Field label="Biggest goal this year" onHelp={setHelp}>
                  <TextField value={form.biggestGoal} onChangeText={setField("biggestGoal")} placeholder="Find a job, get stable, start investing..." />
                </Field>
              </View>
            </View>
          </Card>

          <Card
            title="Debt and wealth building"
            subtitle="This follows typical mainstream advice: get stable first, then invest steadily."
            icon="trending-up-outline"
          >
            <View style={twoColumn}>
              <View style={styles.column}>
                <Field label="Credit-card debt" topic="creditCardDebt" onHelp={setHelp}>
                  <MoneyField value={form.creditCardDebt} onChangeText={setField("creditCardDebt")} placeholder="0" />
                </Field>
                <Field label="Credit-card APR" onHelp={setHelp}>
                  <PercentField value={form.creditCardApr} onChangeText={setField("creditCardApr")} placeholder="24" />
                </Field>
                <Field label="Student loans" onHelp={setHelp}>
                  <MoneyField value={form.studentLoans} onChangeText={setField("studentLoans")} placeholder="0" />
                </Field>
                <Field label="401(k) / 403(b)" onHelp={setHelp}>
                  <MoneyField value={form.retirement401k} onChangeText={setField("retirement401k")} placeholder="0" />
                </Field>
                <Field label="Employer match available" topic="employerMatch" onHelp={setHelp}>
                  <MoneyField value={form.employerMatchAvailable} onChangeText={setField("employerMatchAvailable")} placeholder="0" />
                </Field>
              </View>
              <View style={styles.column}>
                <Field label="HSA eligibility" topic="hsa" onHelp={setHelp}>
                  <PickerField
                    selectedValue={form.hsaEligible}
                    onValueChange={setField("hsaEligible")}
                    items={[
                      ["no", "No"],
                      ["yes", "Yes"],
                    ]}
                  />
                </Field>
                <Field label="HSA coverage" onHelp={setHelp}>
                  <PickerField
                    selectedValue={form.hsaCoverage}
                    onValueChange={setField("hsaCoverage")}
                    items={[
                      ["self", "Self-only"],
                      ["family", "Family"],
                    ]}
                  />
                </Field>
                <Field label="HSA contribution" topic="hsa" onHelp={setHelp}>
                  <MoneyField value={form.hsaContribution} onChangeText={setField("hsaContribution")} placeholder="0" />
                </Field>
                <Field label="Roth IRA" topic="ira" onHelp={setHelp}>
                  <MoneyField value={form.rothIra} onChangeText={setField("rothIra")} placeholder="0" />
                </Field>
                <Field label="Traditional IRA" topic="ira" onHelp={setHelp}>
                  <MoneyField value={form.tradIra} onChangeText={setField("tradIra")} placeholder="0" />
                </Field>
                <Field label="Current investments" topic="currentInvestments" onHelp={setHelp}>
                  <MoneyField value={form.currentInvestments} onChangeText={setField("currentInvestments")} placeholder="0" />
                </Field>
              </View>
            </View>
          </Card>

          <Card
            title={`${form.firstName || "Your"} money snapshot`}
            subtitle={`${FEDERAL_DATA_2026[result.filingStatus].label} · ${result.residency.title}`}
            icon="bar-chart-outline"
            right={<Pressable style={styles.primaryMiniButton} onPress={exportPdf}><Text style={styles.primaryMiniText}>PDF</Text></Pressable>}
          >
            <View style={styles.metricsGrid}>
              <Metric label="Annual take-home" value={currency(result.annualTakeHome)} icon="wallet-outline" />
              <Metric label="Monthly net" value={currency(result.monthlyTakeHome)} icon="calendar-month-outline" />
              <Metric label="Federal tax" value={currency(result.federalTax)} icon="bank-outline" />
              <Metric label="FICA" value={currency(result.ficaTotal)} icon="shield-account-outline" />
              <Metric label="Emergency target" value={currency(result.emergencyTarget)} icon="lifebuoy" />
              <Metric label="Retirement at 65" value={currency(result.retirementProjection)} icon="chart-line" />
            </View>
            <View style={styles.pillRow}>
              <Pill label={`Effective rate ${percent(result.effectiveRate)}`} />
              <Pill label={`Marginal ${percent(result.marginalRate)}`} tone="success" />
              <Pill label={`Deduction ${currency(result.standardDeduction)}`} tone="warning" />
            </View>
          </Card>

          <Card
            title="What to do next"
            subtitle="Short, mainstream, and in the order most beginners are usually taught."
            icon="checkmark-circle-outline"
          >
            <View style={styles.actionList}>
              {result.insights.priorities.map((item, index) => (
                <ActionRow key={`${item.title}-${index}`} title={item.title} detail={item.detail} tone={item.tone} />
              ))}
            </View>
          </Card>

          <Card
            title="Simple calculators"
            subtitle="These make debt payoff, runway, and retirement feel more concrete."
            icon="calculator-outline"
          >
            <View style={styles.calcGrid}>
              <View style={styles.calcBox}>
                <Text style={styles.calcTitle}>Job-search runway</Text>
                <Text style={styles.calcValue}>{result.runwayMonths === Infinity ? "Unlimited" : `${result.runwayMonths.toFixed(1)} mo`}</Text>
                <Text style={styles.calcText}>Cash savings divided by monthly core spending.</Text>
              </View>
              <View style={styles.calcBox}>
                <Text style={styles.calcTitle}>Monthly surplus</Text>
                <Text style={styles.calcValue}>{currency(result.monthlySurplus)}</Text>
                <Text style={styles.calcText}>Monthly take-home minus rent, essentials, and debt payments.</Text>
              </View>
              <View style={styles.calcBox}>
                <Text style={styles.calcTitle}>Card payoff time</Text>
                <Text style={styles.calcValue}>{result.debtMonths === Infinity ? "Payment too low" : `${result.debtMonths} mo`}</Text>
                <Text style={styles.calcText}>Estimate based on current credit-card balance, APR, and monthly debt payment.</Text>
              </View>
              <View style={styles.calcBox}>
                <Text style={styles.calcTitle}>FICA rule used</Text>
                <Text style={styles.calcValue}>{result.ficaExempt ? "Exempt" : "Applied"}</Text>
                <Text style={styles.calcText}>{result.ficaExempt ? "Student visa exemption was applied." : "Standard payroll tax treatment was used."}</Text>
              </View>
            </View>
          </Card>

          <Card
            title="Checklist"
            subtitle="Learn the basics, then keep repeating the boring good habits."
            icon="list-outline"
          >
            {result.wealthChecklist.map((item) => (
              <View key={item.title} style={styles.checkRow}>
                <Ionicons
                  name={item.done ? "checkmark-circle" : "ellipse-outline"}
                  size={20}
                  color={item.done ? COLORS.success : COLORS.accent}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.checkTitle}>{item.title}</Text>
                  <Text style={styles.checkText}>{item.description}</Text>
                </View>
              </View>
            ))}
          </Card>

          <Card
            title="Learn the mainstream way"
            subtitle="This keeps the app simple and steers students away from hype."
            icon="school-outline"
          >
            {LEARNING_SECTIONS.map((section) => (
              <View key={section.title} style={styles.learnBlock}>
                <Text style={styles.learnTitle}>{section.title}</Text>
                <Text style={styles.learnText}>{section.body}</Text>
              </View>
            ))}
            <View style={styles.simpleList}>
              {SIMPLE_CHECKLIST.map((item) => (
                <View key={item} style={styles.simpleListRow}>
                  <Ionicons name="checkmark-outline" size={18} color={COLORS.accent} />
                  <Text style={styles.simpleListText}>{item}</Text>
                </View>
              ))}
            </View>
          </Card>

          <Card
            title="Limits and rules used"
            subtitle="Official federal values are built in. State tax stays editable on purpose."
            icon="library-outline"
          >
            <View style={styles.limitGrid}>
              <View style={styles.limitCell}>
                <Text style={styles.limitLabel}>401(k) limit</Text>
                <Text style={styles.limitValue}>{currency(LIMITS_2026.retirement401k)}</Text>
              </View>
              <View style={styles.limitCell}>
                <Text style={styles.limitLabel}>IRA limit</Text>
                <Text style={styles.limitValue}>{currency(LIMITS_2026.ira)}</Text>
              </View>
              <View style={styles.limitCell}>
                <Text style={styles.limitLabel}>HSA self</Text>
                <Text style={styles.limitValue}>{currency(LIMITS_2026.hsaSelf)}</Text>
              </View>
              <View style={styles.limitCell}>
                <Text style={styles.limitLabel}>HSA family</Text>
                <Text style={styles.limitValue}>{currency(LIMITS_2026.hsaFamily)}</Text>
              </View>
              <View style={styles.limitCell}>
                <Text style={styles.limitLabel}>SS wage base</Text>
                <Text style={styles.limitValue}>{currency(FICA_2026.socialSecurityWageBase)}</Text>
              </View>
              <View style={styles.limitCell}>
                <Text style={styles.limitLabel}>Single deduction</Text>
                <Text style={styles.limitValue}>{currency(FEDERAL_DATA_2026.single.standardDeduction)}</Text>
              </View>
            </View>
          </Card>

          <View style={styles.disclaimer}>
            {result.insights.warnings.map((item) => (
              <Text key={item} style={styles.warningText}>• {item}</Text>
            ))}
            {result.insights.basics.map((item) => (
              <Text key={item} style={styles.disclaimerText}>• {item}</Text>
            ))}
            <Text style={styles.disclaimerFooter}>
              Educational only. Verify final tax filing, treaty treatment, and immigration-sensitive decisions with IRS Publication 519 or a qualified CPA/CFP.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal transparent animationType="fade" visible={!!help} onRequestClose={() => setHelp(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{help?.title}</Text>
              <Pressable onPress={() => setHelp(null)}>
                <Ionicons name="close-outline" size={24} color={COLORS.text} />
              </Pressable>
            </View>
            <Text style={styles.modalText}>{help?.body}</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { padding: 18, paddingBottom: 42 },
  hero: {
    backgroundColor: COLORS.card,
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  heroPills: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  heroTitle: { fontSize: 30, fontWeight: "800", color: COLORS.text, marginBottom: 8 },
  heroSubtitle: { fontSize: 15, lineHeight: 23, color: COLORS.muted, marginBottom: 16 },
  heroButtonRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  primaryButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  primaryButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  secondaryButton: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.soft,
  },
  secondaryButtonText: { color: COLORS.text, fontWeight: "700", fontSize: 15 },
  primaryMiniButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
  },
  primaryMiniText: { color: "#FFFFFF", fontWeight: "700" },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, gap: 10 },
  cardTitleWrap: { flexDirection: "row", gap: 12, flex: 1 },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 20, fontWeight: "800", color: COLORS.text },
  cardSubtitle: { fontSize: 14, lineHeight: 20, color: COLORS.muted, marginTop: 2 },
  scenarioList: { gap: 10 },
  scenarioCard: {
    borderRadius: 18,
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  scenarioTitle: { fontSize: 15, fontWeight: "800", color: COLORS.text, marginBottom: 4 },
  scenarioText: { fontSize: 13, lineHeight: 18, color: COLORS.muted },
  gridTwo: { gap: 14 },
  gridTwoWide: { flexDirection: "row", gap: 14 },
  column: { flex: 1 },
  field: { marginBottom: 14 },
  fieldHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 7 },
  fieldLabel: { fontSize: 13, fontWeight: "700", color: COLORS.text },
  helpButton: { padding: 2 },
  fieldHint: { fontSize: 12, lineHeight: 18, color: COLORS.muted, marginTop: 6 },
  textInput: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FBFDFF",
    paddingHorizontal: 16,
    color: COLORS.text,
    fontSize: 15,
  },
  inputShell: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FBFDFF",
    justifyContent: "center",
  },
  inputWithAdornment: { minHeight: 52, paddingLeft: 34, paddingRight: 34, color: COLORS.text, fontSize: 15 },
  inputPrefix: { position: "absolute", left: 14, color: COLORS.muted, fontWeight: "700" },
  inputSuffix: { position: "absolute", right: 14, color: COLORS.muted, fontWeight: "700" },
  pickerShell: {
    minHeight: 52,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FBFDFF",
    justifyContent: "center",
  },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "space-between" },
  metric: {
    width: "48%",
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#F8FBFF",
    borderRadius: 20,
    padding: 16,
  },
  metricIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.accentSoft,
    marginBottom: 10,
  },
  metricValue: { fontSize: 21, fontWeight: "800", color: COLORS.text },
  metricLabel: { fontSize: 13, lineHeight: 18, color: COLORS.muted, marginTop: 4 },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  pillText: { fontSize: 12, fontWeight: "700" },
  actionList: { gap: 12 },
  actionRow: { borderRadius: 18, padding: 16, flexDirection: "row", gap: 12 },
  actionDot: { width: 10, height: 10, borderRadius: 5, marginTop: 8 },
  actionTitle: { fontSize: 15, fontWeight: "800", marginBottom: 4 },
  actionText: { fontSize: 14, lineHeight: 20, color: COLORS.text },
  calcGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "space-between" },
  calcBox: {
    width: "48%",
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.soft,
    borderRadius: 18,
    padding: 16,
  },
  calcTitle: { fontSize: 14, fontWeight: "800", color: COLORS.text, marginBottom: 6 },
  calcValue: { fontSize: 22, fontWeight: "800", color: COLORS.accent, marginBottom: 6 },
  calcText: { fontSize: 13, lineHeight: 18, color: COLORS.muted },
  checkRow: { flexDirection: "row", gap: 12, marginBottom: 14, alignItems: "flex-start" },
  checkTitle: { fontSize: 15, fontWeight: "800", color: COLORS.text, marginBottom: 3 },
  checkText: { fontSize: 13, lineHeight: 18, color: COLORS.muted },
  learnBlock: { marginBottom: 14 },
  learnTitle: { fontSize: 15, fontWeight: "800", color: COLORS.text, marginBottom: 4 },
  learnText: { fontSize: 14, lineHeight: 20, color: COLORS.muted },
  simpleList: { marginTop: 8, gap: 10 },
  simpleListRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  simpleListText: { flex: 1, fontSize: 14, lineHeight: 20, color: COLORS.text },
  limitGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "space-between" },
  limitCell: {
    width: "48%",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#F8FBFF",
    padding: 16,
  },
  limitLabel: { fontSize: 13, lineHeight: 18, color: COLORS.muted, marginBottom: 4 },
  limitValue: { fontSize: 19, fontWeight: "800", color: COLORS.text },
  disclaimer: { paddingHorizontal: 8, paddingBottom: 12 },
  warningText: { fontSize: 12, lineHeight: 18, color: COLORS.warning, marginBottom: 4 },
  disclaimerText: { fontSize: 12, lineHeight: 18, color: COLORS.muted, marginBottom: 4 },
  disclaimerFooter: { fontSize: 12, lineHeight: 18, color: COLORS.text, marginTop: 8 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(10,20,35,0.35)", justifyContent: "center", padding: 24 },
  modalCard: { backgroundColor: COLORS.card, borderRadius: 22, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  modalTitle: { fontSize: 20, fontWeight: "800", color: COLORS.text },
  modalText: { fontSize: 15, lineHeight: 23, color: COLORS.muted },
});
