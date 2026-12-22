import { editor, KeyCode, KeyMod, languages } from "monaco-editor/editor.js";
import "monaco-editor/features/register.all.js";
// register.all.js only contains the semantic tokens of the viewport, which need a range provider
import "monaco-editor/editor/contrib/semanticTokens/browser/documentSemanticTokens.js";
import editorWorker from "monaco-editor/editor/editor.worker.js?worker";

import { service } from "../dot-monaco/index.js";
import type { Theme } from "../theme.js";

languages.register(service.language);
languages.setMonarchTokensProvider("dot", service.monarchTokens);
languages.setLanguageConfiguration("dot", service.languageConfig);
languages.registerCompletionItemProvider("dot", service.completionItemProvider);
languages.registerHoverProvider("dot", service.hoverProvider);
languages.registerDefinitionProvider("dot", service.definitionProvider);
languages.registerDeclarationProvider("dot", service.declarationProvider);
languages.registerReferenceProvider("dot", service.referenceProvider);
languages.registerDocumentHighlightProvider("dot", service.documentHighlightProvider);
languages.registerSelectionRangeProvider("dot", service.selectionRangeProvider);
languages.registerFoldingRangeProvider("dot", service.foldingRangeProvider);
languages.registerRenameProvider("dot", service.renameProvider);
languages.registerCodeActionProvider("dot", service.codeActionProvider);
languages.registerColorProvider("dot", service.colorProvider);
languages.registerDocumentSemanticTokensProvider("dot", service.semanticTokensProvider);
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

export function setEditorTheme(theme: Theme) {
	// Keep the high contrast theme that Monaco would pick on its own when the OS asks for it
	const contrast = matchMedia("(forced-colors: active)").matches ? "highContrast" : "normal";
	editor.setTheme(monacoThemes[theme][contrast]);
}

export type EditorProps = {
	initialValue?: string | undefined;
	theme: Theme;
	onChangeValue: (value: string, errorCount: number) => void;
	onChangeProblems: (count: number) => void;
	onChangePosition: (line: number, column: number) => void;
};

export default function Editor(
	container: HTMLElement,
	{ initialValue, theme, onChangeValue, onChangeProblems, onChangePosition }: EditorProps,
) {
	// Set before creating, so the editor never paints with the wrong theme
	setEditorTheme(theme);

	const div = document.createElement("div");
	div.style.width = "100%";
	div.style.height = "100%";
	container.append(div);

	const e = editor.create(div, {
		value: initialValue,
		language: "dot",
		lineNumbers: "on",
		wordWrap: "on",
		roundedSelection: false,
		scrollBeyondLastLine: false,
		minimap: { enabled: false },
		automaticLayout: true,
		"semanticHighlighting.enabled": true,
	});

	e.focus();

	const model = e.getModel();
	if (model === null) {
		if (import.meta.env.DEV) {
			console.log("Model is null");
		}
		return e;
	}

	const validate = () => {
		const newMarkers = service.processor.processAndValidate(model);
		editor.setModelMarkers(model, "dot", newMarkers);
		onChangeProblems(newMarkers.length);
		return newMarkers.length;
	};
	model.onDidChangeContent(() => {
		onChangeValue?.(model.getValue(), validate());
	});
	validate();

	e.onDidChangeCursorPosition(({ position }) =>
		onChangePosition(position.lineNumber, position.column),
	);
	onChangePosition(1, 1);

	return e;
}
