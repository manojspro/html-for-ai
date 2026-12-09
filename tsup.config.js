import { defineConfig } from "tsup";

export default defineConfig([
	{
		entry: { index: "src/index.ts" },
		format: ["esm", "cjs"],
		dts: true,
		clean: true,
		treeshake: true,
		sourcemap: true,
		minify: false,
		target: "es2022",
		outDir: "dist",
	},
	{
		entry: { cli: "src/cli.ts" },
		format: ["esm"],
		dts: false,
		clean: false,
		treeshake: true,
		sourcemap: false,
		minify: false,
		target: "es2022",
		outDir: "dist",
		banner: {
			js: "#!/usr/bin/env node",
		},
	},
]);
