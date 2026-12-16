import { type RefObject, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import "bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import "react-split-pane/styles.css";

import "./index.css";

import Navigation from "./components/Navigation.js";
import SplitEditor, { type SplitEditorHandle } from "./components/SplitEditor.js";
import {
	getLastState,
	getThemePreference,
	mergeStates,
	saveLastEngine,
	saveLastSource,
	saveThemePreference,
} from "./config.js";
import { FileSaver } from "./FileSaver.js";
import { exportAs, type SupportedEngine, saveSource } from "./rendering.js";
import { tutorial } from "./samples/index.js";
import { useTheme } from "./theme.js";
import { assertNever, copyToClipboard, getShareUrl, getSourceFromUrl } from "./utils.js";
import { supportedEngines } from "./viz.js";

const defaultEngine = supportedEngines[1];

type AppProps = {
	initialText?: string;
	initialEngine?: SupportedEngine;
};

const SOURCE_SAVE_TIMEOUT = 5 * 1000; // 5 seconds
type Timeout = ReturnType<typeof setTimeout>;

const saver = new FileSaver();

function App({ initialText, initialEngine }: AppProps) {
	const [engine, setEngine] = useState<SupportedEngine>(initialEngine ?? defaultEngine);

	const editorRef: RefObject<SplitEditorHandle | null> = useRef(null);
	const autoSaveTimeoutRef = useRef<Timeout | undefined>(undefined);
	const initialSource = initialText ? initialText : tutorial;

	const [themePreference, setThemePreference] = useState(getThemePreference);
	const theme = useTheme(themePreference);

	useEffect(() => {
		document.documentElement.dataset.bsTheme = theme;
	}, [theme]);

	useEffect(() => {
		return () => {
			if (typeof autoSaveTimeoutRef.current !== "undefined") {
				clearTimeout(autoSaveTimeoutRef.current);
			}
		};
	}, []);

	return (
		<div className="main-container">
			<Navigation
				changeEngine={newEngine => {
					setEngine(newEngine);
					saveLastEngine(engine);
				}}
				currentEngine={engine}
				changeTheme={newPreference => {
					setThemePreference(newPreference);
					saveThemePreference(newPreference);
				}}
				currentTheme={themePreference}
				exportAs={format => {
					const dotSrc = editorRef.current?.getSource();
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
				}}
				loadSample={(sampleDotSrc: string): void => {
					if (!sampleDotSrc) {
						return;
					}
					editorRef.current?.loadSource(sampleDotSrc);
				}}
				share={() => {
					const sourceToShare = editorRef.current?.getSource() ?? "";
					if (!sourceToShare) {
						return false;
					}

					const link = getShareUrl({
						source: sourceToShare,
						engine,
					});

					copyToClipboard(link);
					return true;
				}}
			/>
			<SplitEditor
				ref={editorRef}
				initialSource={initialSource}
				format="svg"
				engine={engine}
				theme={theme}
				onSourceChange={() => {
					if (typeof autoSaveTimeoutRef.current !== "undefined") {
						clearTimeout(autoSaveTimeoutRef.current);
					}

					autoSaveTimeoutRef.current = setTimeout(
						() => saveLastSource(editorRef.current?.getSource() ?? ""),
						SOURCE_SAVE_TIMEOUT,
					);
				}}
			/>
		</div>
	);
}

const initialState = mergeStates(getSourceFromUrl(new URL(window.location.href)), getLastState());

const root = createRoot(document.getElementById("root")!);
root.render(<App initialText={initialState.source} initialEngine={initialState.engine} />);
