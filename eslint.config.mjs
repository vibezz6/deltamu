import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

// Next 16: eslint-config-next ships native ESLint flat configs (the old
// FlatCompat `extends("next/...")` bridge no longer works — it chokes on the
// plugin objects' circular refs). `core-web-vitals` bundles the base
// next/react/hooks/import rules; `typescript` adds the TypeScript rules.
const eslintConfig = [
  ...coreWebVitals,
  ...typescript,
  {
    // eslint-config-next 16 turns on newer, opinionated react-hooks rules that
    // flag intentional patterns here — hydration mounted-flags, the deep-work
    // player's timer/dwell effects, and debounce refs. Keep them as warnings
    // (visible tech-debt) rather than refactoring known-good code to satisfy
    // them; revisit case-by-case.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
    },
  },
  {
    ignores: ["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts"],
  },
];

export default eslintConfig;
