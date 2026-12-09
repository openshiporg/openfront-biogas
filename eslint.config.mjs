import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

// Next 16 removed `next lint`; `npm run lint` runs this flat config.
// Same policy as Openfront: the dashboard inherited from the starter predates the React Compiler
// lint rules bundled with Next 16, so that debt stays visible as warnings, not release blockers.
const warn = [
  "@next/next/no-img-element",
  "@next/next/no-assign-module-variable",
  "@typescript-eslint/ban-ts-comment",
  "@typescript-eslint/no-explicit-any",
  "@typescript-eslint/no-non-null-asserted-optional-chain",
  "@typescript-eslint/no-require-imports",
  "@typescript-eslint/no-unused-expressions",
  "@typescript-eslint/no-unused-vars",
  "prefer-const",
  "react-hooks/error-boundaries",
  "react-hooks/exhaustive-deps",
  "react-hooks/immutability",
  "react-hooks/incompatible-library",
  "react-hooks/preserve-manual-memoization",
  "react-hooks/purity",
  "react-hooks/refs",
  "react-hooks/rules-of-hooks",
  "react-hooks/set-state-in-effect",
  "react-hooks/static-components",
  "react/no-children-prop",
  "react/no-unescaped-entities",
];

const eslintConfig = [
  { ignores: [".keystone/**", ".next/**", "node_modules/**", "migrations/**", "out/**", "build/**", "next-env.d.ts"] },
  ...coreWebVitals,
  ...typescript,
  { files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"], rules: Object.fromEntries(warn.map((rule) => [rule, "warn"])) },
  { files: ["**/*.cjs"], rules: { "@typescript-eslint/no-require-imports": "off", "@next/next/no-assign-module-variable": "off" } },
];

export default eslintConfig;
