import { defineConfig, globalIgnores } from "eslint/config";
import expo from "eslint-config-expo/flat.js";

export default defineConfig([
  ...expo,
  globalIgnores([
    ".next/**", ".expo/**", "out/**", "build/**", "cdk.out/**",
    "playwright-report/**", "test-results/**", "public/maplibre/**",
  ]),
]);
