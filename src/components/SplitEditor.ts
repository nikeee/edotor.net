import type * as monaco from "monaco-editor/editor.js";

import { getSplitConfig, saveSplitConfig } from "../config.js";
import { h } from "../dom.js";
import type { SupportedEngine, SupportedFormat } from "../rendering.js";
import type { Theme } from "../theme.js";
import type { GraphPaneProps } from "./GraphPane.js";
import SplitPane from "./SplitPane.js";

export type SplitEditorHandle = {
	element: HTMLElement;
	loadSource: (source: string) => void;
	getSource: () => string;
	setEngine: (engine: SupportedEngine) => void;
	setTheme: (theme: Theme) => void;
};

export type SplitEditorProps = {
	initialSource: string;
	format: SupportedFormat;
	engine: SupportedEngine;
	theme: Theme;
	onSourceChange: () => void;
};

type SplitEditorState = SourceState | ErroredState;
type SourceState = {
	dotSrc: string;
	errorCount?: undefined;
	lastKnownGoodSrc?: undefined;
};
type ErroredState = {
	dotSrc?: undefined;
	errorCount: number;
	lastKnownGoodSrc?: string;
};

/**
 * Shows a loading bar in the container until the module is loaded, or a message if that fails.
 */
async function loadInto<T>(
	container: HTMLElement,
	load: () => Promise<T>,
	errorMessage: string,
): Promise<T | undefined> {
	const loader = h(
		"div",
		{ class: "loading" },
		h("span", { class: "bar-loader" }, h("span"), h("span")),
	);
	container.append(loader);
	try {
		return await load();
	} catch (e) {
		console.error(e);
		container.textContent = errorMessage;
		return undefined;
	} finally {
		loader.remove();
	}
}

export default function SplitEditor({
	initialSource,
	format,
	engine,
	theme,
	onSourceChange,
}: SplitEditorProps): SplitEditorHandle {
	let editor: monaco.editor.IStandaloneCodeEditor | undefined;
	let updateGraphPane: ((props: GraphPaneProps) => void) | undefined;

	let state: SplitEditorState = {
		dotSrc: initialSource,
	};

	const render = () =>
		updateGraphPane?.({
			hasErrors: !!(state.errorCount && state.errorCount > 0),
			dotSrc: state.dotSrc || state.lastKnownGoodSrc || "",
			engine,
			format,
			theme,
		});

	const setState = (newState: SplitEditorState) => {
		state = newState;
		render();
	};

	const splitPane = SplitPane({
		defaultSize: getSplitConfig() || "50%",
		minSize: 50,
		onResize: sizes => saveSplitConfig(sizes[0]),
	});

	let editorModule: typeof import("./Editor.js") | undefined;
	void loadInto(
		splitPane.left,
		async () => {
			[editorModule] = await Promise.all([import("./Editor.js"), splitPane.ready]);
			return editorModule.default(splitPane.left, {
				initialValue: initialSource,
				theme,
				onChangeValue: (value, errors) => {
					if (errors === 0) {
						setState({ dotSrc: value });
						return;
					}
					setState({
						errorCount: errors,
						lastKnownGoodSrc: state.dotSrc ?? state.lastKnownGoodSrc,
					});

					onSourceChange?.();
				},
			});
		},
		"Could not load editor",
	).then(e => {
		editor = e;
	});

	void loadInto(
		splitPane.right,
		async () => {
			const [{ default: GraphPane }] = await Promise.all([
				import("./GraphPane.js"),
				splitPane.ready,
			]);
			return GraphPane(splitPane.right);
		},
		"Could not load graph preview",
	).then(update => {
		updateGraphPane = update;
		render();
	});

	return {
		element: splitPane.element,
		loadSource: (source: string) => {
			editor?.setValue(source);
			setState({ dotSrc: source });
		},
		getSource: () => editor?.getValue() ?? "",
		setEngine: newEngine => {
			engine = newEngine;
			render();
		},
		setTheme: newTheme => {
			theme = newTheme;
			editorModule?.setEditorTheme(theme);
			render();
		},
	};
}
