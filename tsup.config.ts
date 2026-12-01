import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/vercel.ts"],
  format: ["cjs"],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  outDir: "dist",
  target: "es2022",
  minify: false,
  bundle: true,
  treeshake: true,
});
