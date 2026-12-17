import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { defineConfig, loadEnv, lazyPlugins, type Plugin } from "vite-plus";
import { ViteEjsPlugin } from "vite-plugin-ejs";
import { viteStaticCopy } from "vite-plugin-static-copy";

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd());
	return {
		publicDir: "assets",
		staged: {
			"*.{js,ts,tsx,jsx,css}": "vp fmt",
		},
		fmt: {
			ignorePatterns: ["*.md", "index.html"],
			arrowParens: "avoid",
		},
		lint: {
			plugins: ["typescript"],
			jsPlugins: [
				{
					name: "vite-plus",
					specifier: "vite-plus/oxlint-plugin",
				},
			],
			options: {
				typeAware: true,
				typeCheck: true,
			},
			rules: {
				"vite-plus/prefer-vite-plus-imports": "error",
			},
		},
		plugins: lazyPlugins(() => [
			serviceWorker(),
			viteStaticCopy({
				targets: [
					{
						src: "CNAME",
						dest: "",
					},
				],
			}),
			ViteEjsPlugin(
				{
					includeMatomo: !!env.VITE_MATOMO_API_BASE,
					matomoApiBase: env.VITE_MATOMO_API_BASE,
					version: env.VITE_VERSION,
				},
				{
					ejs: {
						beautify: false,
					},
				},
			),
		]),
	};
});

/** Emits `sw.js`, which precaches every file of the bundle so the app works offline. */
function serviceWorker(): Plugin {
	return {
		name: "service-worker",
		apply: "build",
		enforce: "post",
		generateBundle(_, bundle) {
			const files = Object.values(bundle).filter(f => !f.fileName.endsWith(".map"));

			const hash = createHash("sha256");
			for (const f of files) {
				hash.update(f.fileName).update(f.type === "chunk" ? f.code : f.source);
			}

			if (!files.some(f => f.fileName === "index.html")) {
				this.error("index.html is missing from the bundle");
			}

			const version = hash.digest("hex").slice(0, 16);
			const precache = files.map(f => (f.fileName === "index.html" ? "./" : f.fileName));
			const source = readFileSync("src/sw.js", "utf-8")
				.replace("__VERSION__", () => version)
				.replace("__PRECACHE__", () => JSON.stringify(precache));

			this.emitFile({ type: "asset", fileName: "sw.js", source });
		},
	};
}
