import "bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";

import "./index.css";

import Navigation from "./components/Navigation.js";
import SplitEditor from "./components/SplitEditor.js";
import {
	getLastState,
	getThemePreference,
	mergeStates,
	saveLastEngine,
	saveLastSource,
	saveThemePreference,
} from "./config.js";
import { h } from "./dom.js";
import { FileSaver } from "./FileSaver.js";
import { exportAs, type SupportedEngine, saveSource } from "./rendering.js";
import { tutorial } from "./samples/index.js";
import { onSystemThemeChange, resolveTheme } from "./theme.js";
import { assertNever, copyToClipboard, getShareUrl, getSourceFromUrl } from "./utils.js";
import { supportedEngines } from "./viz.js";

const defaultEngine = supportedEngines[1];

type AppProps = {
	initialText?: string | undefined;
	initialEngine?: SupportedEngine | undefined;
};

const SOURCE_SAVE_TIMEOUT = 5 * 1000; // 5 seconds

const saver = new FileSaver();

function App({ initialText, initialEngine }: AppProps) {
	let engine: SupportedEngine = initialEngine ?? defaultEngine;

	let autoSaveTimeout: ReturnType<typeof setTimeout> | undefined;
	const initialSource = initialText ? initialText : tutorial;

	let themePreference = getThemePreference();
	let theme = resolveTheme(themePreference);
	document.documentElement.dataset.bsTheme = theme;

	const updateTheme = () => {
		const newTheme = resolveTheme(themePreference);
		if (newTheme !== theme) {
			theme = newTheme;
			document.documentElement.dataset.bsTheme = theme;
			splitEditor.setTheme(theme);
		}
	};
	onSystemThemeChange(updateTheme);

	const navigation = Navigation({
		changeEngine: newEngine => {
			saveLastEngine(engine);
			engine = newEngine;
			splitEditor.setEngine(engine);
		},
		currentEngine: engine,
		changeTheme: newPreference => {
			themePreference = newPreference;
			saveThemePreference(newPreference);
			navigation.setTheme(newPreference);
			updateTheme();
		},
		currentTheme: themePreference,
		exportAs: format => {
			const dotSrc = splitEditor.getSource();
			if (!dotSrc) {
				return;
			}

			switch (format) {
				case "gv":
					saveSource(dotSrc, saver);
					return;
				case "png":
				case "svg":
					void exportAs(dotSrc, format, { engine }, saver).catch(() => {
						console.log(`Exporting as ${format} failed.`);
					});
					return;
				default:
					assertNever(format);
			}
		},
		loadSample: (sampleDotSrc: string): void => {
			if (!sampleDotSrc) {
				return;
			}
			splitEditor.loadSource(sampleDotSrc);
		},
		share: () => {
			const sourceToShare = splitEditor.getSource();
			if (!sourceToShare) {
				return false;
			}

			const link = getShareUrl({
				source: sourceToShare,
				engine,
			});

			copyToClipboard(link);
			return true;
		},
	});

	const splitEditor = SplitEditor({
		initialSource,
		format: "svg",
		engine,
		theme,
		onSourceChange: () => {
			clearTimeout(autoSaveTimeout);
			autoSaveTimeout = setTimeout(
				() => saveLastSource(splitEditor.getSource()),
				SOURCE_SAVE_TIMEOUT,
			);
		},
	});

	return h("div", { class: "main-container" }, navigation.element, splitEditor.element);
}

const initialState = mergeStates(getSourceFromUrl(new URL(window.location.href)), getLastState());

document
	.getElementById("root")!
	.append(App({ initialText: initialState.source, initialEngine: initialState.engine }));

if (import.meta.env.PROD && "serviceWorker" in navigator) {
	navigator.serviceWorker
		.register("/sw.js")
		.catch(err => console.error("Service worker registration failed", err));
}
