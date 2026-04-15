# FinCal Student — Launch Guide

## Goal

Run the app locally, create a TestFlight build, and finish the small release tasks still needed for App Store submission.

## 1. Local setup

```bash
cd MoneyCoachRN
npm install
npx expo start
```

This version does not depend on an external AI API. The calculator and recommendation engine run on-device.

## 2. iOS build setup

```bash
npm install -g eas-cli
eas login
```

Before building:
- Replace `com.yourname.fincalstudent` in `app.json` with your real bundle identifier
- Set the final production app name if you want something different from `FinCal Student`
- Add real app icons and splash assets before App Store submission

## 3. TestFlight build

```bash
eas build --platform ios --profile preview
eas submit --platform ios --profile production
```

## 4. Suggested App Store description

```text
FinCal Student helps international students understand take-home pay, likely federal taxes, FICA treatment, emergency-fund runway, and priority next steps.

Users can enter their visa/tax setup, wages, taxable scholarship, retirement contributions, monthly spending, and debt to see:

• 2026 federal tax and standard-deduction planning estimates
• International-student FICA and residency guidance
• Emergency-fund and cash-runway targets
• Actionable priorities for debt, savings, HSA, IRA, and employer match
• A shareable PDF summary generated on-device

Private by design: no account required and no backend required for the core experience.

Educational only — not tax, immigration, or investment advice.
```

## 5. Suggested screenshots

- Hero + tax setup screen
- Results snapshot
- Priority actions screen
- PDF export/share flow

## 6. Common issues

- `eas build` fails: run `expo doctor`
- Picker issues on iOS: confirm `@react-native-picker/picker` installed correctly
- PDF export fails: confirm `expo-print` and `expo-sharing` remain in `package.json`
- App Store rejection risk: replace placeholder bundle IDs and add production icons before submission
