import { createService, type SourceFile } from "dot-language-support";
import type { editor, languages, Position } from "monaco-editor/editor.js";
import { TextDocument } from "vscode-languageserver-textdocument";

import * as m2p from "./monaco-to-protocol.js";
import * as p2m from "./protocol-to-monaco.js";
import tokenConfig from "./xdot";

const ls = createService();

export interface MonacoService {
	processor: LanguageProcessor;
	language: languages.ILanguageExtensionPoint;
	monarchTokens: languages.IMonarchLanguage;
	languageConfig: languages.LanguageConfiguration;
	completionItemProvider: languages.CompletionItemProvider;
	hoverProvider: languages.HoverProvider;
	definitionProvider: languages.DefinitionProvider;
	declarationProvider: languages.DeclarationProvider;
	referenceProvider: languages.ReferenceProvider;
	documentHighlightProvider: languages.DocumentHighlightProvider;
	selectionRangeProvider: languages.SelectionRangeProvider;
	foldingRangeProvider: languages.FoldingRangeProvider;
	renameProvider: languages.RenameProvider;
	codeActionProvider: languages.CodeActionProvider;
	colorProvider: languages.DocumentColorProvider;
	semanticTokensProvider: languages.DocumentSemanticTokensProvider;
}

export interface LanguageProcessor {
	process(model: editor.IReadOnlyModel): ParsedDocument;
	validate(document: ParsedDocument): editor.IMarkerData[];
	processAndValidate(model: editor.IReadOnlyModel): editor.IMarkerData[];
}

const processor: LanguageProcessor = {
	process(model): ParsedDocument {
		const document = TextDocument.create(
			model.uri.toString(),
			model.id,
			model.getVersionId(),
			model.getValue(),
		);
		return {
			document,
			sourceFile: ls.parseDocument(document),
		};
	},
	validate(doc: ParsedDocument) {
		return p2m.asDiagnostics(ls.validateDocument(doc.document, doc.sourceFile));
	},
	processAndValidate(model) {
		const doc = this.process(model);
		return this.validate(doc);
	},
};

export interface ParsedDocument {
	document: TextDocument;
	sourceFile: SourceFile;
}

export const service = {
	language: {
		id: "dot",
		extensions: [".dot", ".gv"],
		aliases: ["DOT", "dot", "Graphviz"],
		mimetypes: ["text/vnd.graphviz"],
	},
	monarchTokens: tokenConfig as unknown as languages.IMonarchLanguage,
	languageConfig: {
		wordPattern: /(-?\d*\.\d*)|(\w+[0-9]*)/,
		// Takem from: https://github.com/Microsoft/monaco-json/blob/master/src/jsonMode.ts#L42-L60
		comments: {
			lineComment: "//",
			blockComment: ["/*", "*/"],
		},
		brackets: [
			["{", "}"],
			["[", "]"],
		],
		autoClosingPairs: [
			{ open: "{", close: "}", notIn: ["string"] },
			{ open: "[", close: "]", notIn: ["string"] },
			{ open: '"', close: '"', notIn: ["string"] },
		],
	},
	completionItemProvider: {
		triggerCharacters: ["=", ",", "["],
		provideCompletionItems(model: editor.ITextModel, position: Position) {
			const data = processor.process(model);

			const completions = ls.getCompletions(
				data.document,
				data.sourceFile,
				m2p.asPosition(position.lineNumber, position.column),
			);

			return p2m.asCompletionResult(completions);
		},
	},
	hoverProvider: {
		provideHover(model, position) {
			const data = processor.process(model);

			const hover = ls.hover(
				data.document,
				data.sourceFile,
				m2p.asPosition(position.lineNumber, position.column),
			);
			return p2m.asHover(hover);
		},
	},
	definitionProvider: {
		provideDefinition(model, position) {
			const data = processor.process(model);

			const definition = ls.findDefinition(
				data.document,
				data.sourceFile,
				m2p.asPosition(position.lineNumber, position.column),
			);
			return p2m.asDefinitionResult(definition);
		},
	},
	declarationProvider: {
		provideDeclaration(model, position) {
			const data = processor.process(model);

			const declaration = ls.findDeclaration(
				data.document,
				data.sourceFile,
				m2p.asPosition(position.lineNumber, position.column),
			);
			return p2m.asDefinitionResult(declaration);
		},
	},
	selectionRangeProvider: {
		provideSelectionRanges(model, positions) {
			const data = processor.process(model);

			const ranges = ls.getSelectionRanges(
				data.document,
				data.sourceFile,
				positions.map(p => m2p.asPosition(p.lineNumber, p.column)),
			);
			return p2m.asSelectionRanges(ranges);
		},
	},
	foldingRangeProvider: {
		provideFoldingRanges(model) {
			const data = processor.process(model);

			const ranges = ls.getFoldingRanges(data.document, data.sourceFile);
			return p2m.asFoldingRanges(ranges);
		},
	},
	referenceProvider: {
		provideReferences(model, position, context) {
			const data = processor.process(model);

			const refs = ls.findReferences(
				data.document,
				data.sourceFile,
				m2p.asPosition(position.lineNumber, position.column),
				context,
			);
			return p2m.asReferences(refs);
		},
	},
	documentHighlightProvider: {
		provideDocumentHighlights(model, position) {
			const data = processor.process(model);

			const highlights = ls.getDocumentHighlights(
				data.document,
				data.sourceFile,
				m2p.asPosition(position.lineNumber, position.column),
			);
			return p2m.asDocumentHighlights(highlights);
		},
	},
	renameProvider: {
		resolveRenameLocation(model, position) {
			const data = processor.process(model);

			const location = ls.prepareRename(
				data.document,
				data.sourceFile,
				m2p.asPosition(position.lineNumber, position.column),
			);
			return p2m.asRenameLocation(location, position);
		},
		provideRenameEdits(model, position, newName) {
			const data = processor.process(model);

			const workspaceEdit = ls.renameSymbol(
				data.document,
				data.sourceFile,
				m2p.asPosition(position.lineNumber, position.column),
				newName,
			);
			return p2m.asWorkspaceEdit(workspaceEdit);
		},
	},
	codeActionProvider: {
		provideCodeActions(model, range, context) {
			const data = processor.process(model);

			const actions = ls.getCodeActions(
				data.document,
				data.sourceFile,
				m2p.asRange(range),
				m2p.asCodeActionContext(context),
			);
			return p2m.asCodeActionList(actions);
		},
	},
	colorProvider: {
		provideDocumentColors(model) {
			const data = processor.process(model);
			const res = ls.getDocumentColors(data.document, data.sourceFile);

			return p2m.asColorInformation(res);
		},
		provideColorPresentations(model, colorInfo) {
			const data = processor.process(model);

			const res = ls.getColorRepresentations(
				data.document,
				data.sourceFile,
				colorInfo.color,
				m2p.asRange(colorInfo.range),
			);
			return p2m.asColorPresentations(res);
		},
	},
	semanticTokensProvider: {
		getLegend: () => ls.getSemanticTokensLegend(),
		provideDocumentSemanticTokens(model) {
			const data = processor.process(model);
			const tokens = ls.getSemanticTokens(data.document, data.sourceFile);
			return { data: new Uint32Array(tokens.data) };
		},
		releaseDocumentSemanticTokens() {},
	},
	processor,
} satisfies MonacoService;
