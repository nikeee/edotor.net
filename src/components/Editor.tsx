import { editor, KeyCode, KeyMod, languages } from "monaco-editor/editor.js";
import "monaco-editor/features/register.all.js";
import editorWorker from "monaco-editor/editor/editor.worker.js?worker";
import type React from "react";
import { useLayoutEffect, useRef } from "react";

import { registerCommands, service } from "../dot-monaco/index.js";
import type { Theme } from "../theme.js";

languages.register(service.language);
languages.setMonarchTokensProvider("dot", service.monarchTokens);
languages.setLanguageConfiguration("dot", service.languageConfig);
languages.registerCompletionItemProvider("dot", service.completionItemProvider);
languages.registerHoverProvider("dot", service.hoverProvider);
languages.registerDefinitionProvider("dot", service.definitionProvider);
languages.registerDeclarationProvider("dot", service.declarationProvider);
languages.registerReferenceProvider("dot", service.referenceProvider);
languages.registerSelectionRangeProvider("dot", service.selectionRangeProvider);
languages.registerFoldingRangeProvider("dot", service.foldingRangeProvider);
languages.registerRenameProvider("dot", service.renameProvider);
languages.registerCodeActionProvider("dot", service.codeActionProvider);
languages.registerColorProvider("dot", service.colorProvider);
// TODO: Check if we have other providers to register (or if we can implement some)

// Release Ctrl+L so the browser address bar shortcut still works (#41).
editor.addKeybindingRule({ keybinding: KeyMod.CtrlCmd | KeyCode.KeyL, command: null });

self.MonacoEnvironment = {
	getWorker(_unused: unknown, _label: string) {
		return new editorWorker();
	},
};

const monacoThemes = {
	light: { normal: "vs", highContrast: "hc-light" },
	dark: { normal: "vs-dark", highContrast: "hc-black" },
} as const;

export type EditorProps = {
	initialValue?: string | undefined;
	theme: Theme;
	onChangeValue: (value: string, errorCount: number) => void;
	ref?: React.Ref<editor.IStandaloneCodeEditor | null>;
};

export default function Editor({ initialValue, theme, onChangeValue, ref }: EditorProps) {
	const initialValueRef = useRef(initialValue);

	// Layout effect, so the editor never paints with the wrong theme
	useLayoutEffect(() => {
		// Keep the high contrast theme that Monaco would pick on its own when the OS asks for it
		const contrast = matchMedia("(forced-colors: active)").matches ? "highContrast" : "normal";
		editor.setTheme(monacoThemes[theme][contrast]);
	}, [theme]);

	return (
		<div
			style={{
				width: "100%",
				height: "100%",
			}}
			ref={div => {
				const setExternalRef = (value: editor.IStandaloneCodeEditor | null) => {
					if (typeof ref === "function") {
						ref(value);
					} else if (ref && "current" in ref) {
						ref.current = value;
					}
				};

				if (!div) {
					setExternalRef(null);
					return;
				}

				const e = editor.create(div, {
					value: initialValueRef.current,
					language: "dot",
					lineNumbers: "on",
					wordWrap: "on",
					roundedSelection: false,
					scrollBeyondLastLine: false,
					minimap: { enabled: false },
					automaticLayout: true,
				});

				setExternalRef(e);

				registerCommands(e);

				e.focus();

				const model = e.getModel();
				if (model === null) {
					if (import.meta.env.DEV) {
						console.log("Model is null");
					}

					return () => {
						setExternalRef(null);
						e?.dispose();
					};
				}

				model.onDidChangeContent(() => {
					const newMarkers = service.processor.processAndValidate(model);
					onChangeValue?.(model.getValue(), newMarkers.length);
					editor.setModelMarkers(model, "dot", newMarkers);
				});

				return () => {
					model.dispose();
					setExternalRef(null);
					e?.dispose();
				};
			}}
		></div>
	);
}
