import type * as monaco from "monaco-editor/editor.js";
import { lazy, Suspense, useImperativeHandle, useRef, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { BarLoader } from "react-spinners";
import { Pane, SplitPane } from "react-split-pane";

import { getSplitConfig, saveSplitConfig } from "../config.js";
import type { SupportedEngine, SupportedFormat } from "../rendering.js";
import type { Theme } from "../theme.js";

const EditorLazy = lazy(() => import("./Editor.js"));
const GraphPaneLazy = lazy(() => import("./GraphPane.js"));

export type SplitEditorHandle = {
	loadSource: (source: string) => void;
	getSource: () => string;
};

export type SplitEditorProps = {
	initialSource: string;
	format: SupportedFormat;
	engine: SupportedEngine;
	theme: Theme;
	onSourceChange: () => void;
	ref?: React.Ref<SplitEditorHandle>;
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

const loadingStyle = {
	position: "absolute",
	display: "flex",
	inset: "0",
	justifyContent: "center",
	alignItems: "center",
} as const;

export default function SplitEditor({
	initialSource,
	format,
	engine,
	theme,
	onSourceChange,
	ref,
}: SplitEditorProps) {
	const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
	const loaderColor = theme === "dark" ? "#ffffff" : "#000000";

	const [initialValue] = useState(initialSource);

	const [state, setState] = useState<SplitEditorState>({
		dotSrc: initialSource,
	});

	useImperativeHandle(ref, () => ({
		loadSource: (source: string) => {
			editorRef.current?.setValue(source);
			setState({ dotSrc: source });
		},
		getSource: () => editorRef.current?.getValue() ?? "",
	}));

	const sourceToRender = state.dotSrc || state.lastKnownGoodSrc || "";
	console.log({ sourceToRender, state });

	return (
		<SplitPane direction="horizontal" onResize={sizes => saveSplitConfig(sizes[0])}>
			<Pane minSize="50px" defaultSize={getSplitConfig() || "50%"}>
				<ErrorBoundary fallback="Could not load editor">
					<Suspense
						fallback={
							<div style={loadingStyle}>
								<BarLoader color={loaderColor} />
							</div>
						}
					>
						<EditorLazy
							ref={editorRef}
							initialValue={initialValue}
							theme={theme}
							onChangeValue={(value, errors) => {
								if (errors === 0) {
									setState({ dotSrc: value });
									return;
								}
								setState(prev => ({
									errorCount: errors,
									lastKnownGoodSrc: prev.dotSrc ?? prev.lastKnownGoodSrc,
								}));

								onSourceChange?.();
							}}
						/>
					</Suspense>
				</ErrorBoundary>
			</Pane>
			<Pane>
				<ErrorBoundary fallback="Could not load graph preview">
					<Suspense
						fallback={
							<div style={loadingStyle}>
								<BarLoader color={loaderColor} />
							</div>
						}
					>
						<GraphPaneLazy
							hasErrors={!!(state.errorCount && state.errorCount > 0)}
							dotSrc={sourceToRender}
							engine={engine}
							format={format}
							theme={theme}
						/>
					</Suspense>
				</ErrorBoundary>
			</Pane>
		</SplitPane>
	);
}
