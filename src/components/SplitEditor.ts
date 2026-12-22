import type * as monaco from "monaco-editor/editor.js";

import { getSplitConfig, saveSplitConfig } from "../config.js";
import { h } from "../dom.js";
import type { SupportedEngine, SupportedFormat } from "../rendering.js";
import type { Theme } from "../theme.js";
import { supportedEngines } from "../viz.js";
import type { GraphPaneProps } from "./GraphPane.js";
import ItemSelection from "./ItemSelection.js";
import Panel from "./Panel.js";
import SplitPane from "./SplitPane.js";
import StatusBar from "./StatusBar.js";

const engineDetails: Record<SupportedEngine, string> = {
	circo: "circular",
	dot: "layered",
	fdp: "force-directed",
	neato: "spring model",
	osage: "packed clusters",
	twopi: "radial",
};

export type SplitEditorHandle = {
	element: HTMLElement;
	statusBar: HTMLElement;
	loadSource: (source: string) => void;
	getSource: () => string;
	setTheme: (theme: Theme) => void;
};

export type SplitEditorProps = {
	initialSource: string;
	format: SupportedFormat;
	engine: SupportedEngine;
	theme: Theme;
	onSourceChange: () => void;
	onEngineChange: (engine: SupportedEngine) => void;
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
	onEngineChange,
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

	const statusBar = StatusBar({
		onClickProblems: () => {
			editor?.focus();
			editor?.trigger("status-bar", "editor.action.marker.next", undefined);
		},
	});

	const editorBody = Panel(splitPane.left, "Source");
	const graphBody = Panel(
		splitPane.right,
		"Preview",
		ItemSelection({
			onChangeItem: newEngine => {
				engine = newEngine;
				onEngineChange(newEngine);
				render();
			},
			defaultItem: engine,
			possibleItems: supportedEngines,
			details: engineDetails,
			label: "Engine",
			className: "engine",
		}),
	);

	let editorModule: typeof import("./Editor.js") | undefined;
	void loadInto(
		editorBody,
		async () => {
			[editorModule] = await Promise.all([import("./Editor.js"), splitPane.ready]);
			return editorModule.default(editorBody, {
				initialValue: initialSource,
				theme,
				onChangeProblems: statusBar.setProblems,
				onChangePosition: statusBar.setPosition,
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
		graphBody,
		async () => {
			const [{ default: GraphPane }] = await Promise.all([
				import("./GraphPane.js"),
				splitPane.ready,
			]);
			return GraphPane(graphBody);
		},
		"Could not load graph preview",
	).then(update => {
		updateGraphPane = update;
		render();
	});

	return {
		element: splitPane.element,
		statusBar: statusBar.element,
		loadSource: (source: string) => {
			editor?.setValue(source);
			setState({ dotSrc: source });
		},
		getSource: () => editor?.getValue() ?? "",
		setTheme: newTheme => {
			theme = newTheme;
			editorModule?.setEditorTheme(theme);
			render();
		},
	};
}
