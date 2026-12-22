import * as monaco from "monaco-editor/editor.js";
import * as ls from "vscode-languageserver-types";

export function asPosition(value: undefined | null): undefined;
export function asPosition(value: ls.Position): monaco.Position;
export function asPosition(value: ls.Position | undefined | null): monaco.Position | undefined;
export function asPosition(value: ls.Position | undefined | null): monaco.Position | undefined {
	return value ? new monaco.Position(value.line, value.character) : undefined;
}

export function asRange(value: undefined | null): undefined;
export function asRange(value: ls.Range): monaco.Range;
export function asRange(value: ls.Range | undefined | null): monaco.Range | undefined;
export function asRange(value: ls.Range | undefined | null): monaco.Range | undefined {
	return value
		? new monaco.Range(
				value.start.line + 1,
				value.start.character + 1,
				value.end.line + 1,
				value.end.character + 1,
			)
		: undefined;
}

export function asDiagnostics(diagnostics: ls.Diagnostic[]): monaco.editor.IMarkerData[] {
	return diagnostics.map(diagnostic => {
		const range = asRange(diagnostic.range);
		return {
			severity: asSeverity(diagnostic.severity),
			startLineNumber: range.startLineNumber,
			startColumn: range.startColumn,
			endLineNumber: range.endLineNumber,
			endColumn: range.endColumn,
			message: ls.Diagnostic.getMessageString(diagnostic),
			code:
				typeof diagnostic.code === "string"
					? diagnostic.code
					: String(diagnostic.code || ""),
			source: diagnostic.source,
			tags: diagnostic.tags,
		};
	});
}

export function asCompletionList(
	completions: ls.CompletionItem[] | null | undefined,
	position: monaco.Position,
): monaco.languages.CompletionList {
	const defaultMonacoRange = monaco.Range.fromPositions(position);
	return {
		incomplete: false,
		suggestions: (completions ?? []).map(item =>
			asCompletionItem(item, defaultMonacoRange, undefined),
		),
	};
}

export function asCompletionResult(
	result: ls.CompletionItem[] | null | undefined,
): monaco.languages.CompletionList {
	if (!result) {
		return {
			incomplete: false,
			suggestions: [],
		};
	}
	const suggestions = result.map(item => asCompletionItem(item, undefined, undefined));
	return {
		incomplete: false,
		suggestions,
	};
}

export function asCompletionItem(
	item: ls.CompletionItem,
	defaultRange: monaco.IRange | undefined,
	insertTextReplaceRange?: monaco.IRange,
): monaco.languages.CompletionItem {
	const textEdit = item.textEdit;
	const range =
		textEdit && "range" in textEdit
			? asRange(textEdit.range)
			: textEdit && "insert" in textEdit
				? asRange(textEdit.insert)
				: insertTextReplaceRange || defaultRange!;

	const documentation = asDocumentation(item.documentation);

	const result: monaco.languages.CompletionItem = {
		label: item.label,
		kind:
			item.kind !== undefined
				? asCompletionItemKind(item.kind)
				: monaco.languages.CompletionItemKind.Text,
		detail: item.detail,
		documentation,
		insertText:
			(textEdit && "newText" in textEdit ? textEdit.newText : undefined) ||
			item.insertText ||
			item.label,
		insertTextRules:
			item.insertTextFormat === 2
				? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet
				: undefined,
		range,
		sortText: item.sortText,
		filterText: item.filterText,
		preselect: item.preselect,
		additionalTextEdits: item.additionalTextEdits?.map(edit => ({
			range: asRange(edit.range),
			text: edit.newText,
		})),
		command: item.command as monaco.languages.Command | undefined,
		commitCharacters: item.commitCharacters,
	};

	return result;
}

export function asHover(hover: null | undefined): null;
export function asHover(hover: ls.Hover): monaco.languages.Hover;
export function asHover(hover: ls.Hover | null | undefined): monaco.languages.Hover | null;
export function asHover(hover: ls.Hover | null | undefined): monaco.languages.Hover | null {
	return hover
		? {
				contents: asHoverContents(hover.contents),
				range: hover.range ? asRange(hover.range) : undefined,
			}
		: null;
}

export function asDefinitionResult(
	definition: ls.Location | ls.Location[] | null | undefined,
): monaco.languages.Definition | null {
	if (!definition) {
		return null;
	}

	if (Array.isArray(definition)) {
		return definition.map(loc => asLocation(loc));
	}

	return asLocation(definition);
}

export function asSelectionRanges(
	ranges: ls.SelectionRange[] | null | undefined,
): monaco.languages.SelectionRange[][] {
	if (!ranges) {
		return [];
	}

	return ranges.map(root => {
		const chain: monaco.languages.SelectionRange[] = [];
		let current: ls.SelectionRange | undefined = root;
		while (current) {
			chain.push({ range: asRange(current.range) });
			current = current.parent;
		}
		return chain;
	});
}

export function asFoldingRanges(
	ranges: ls.FoldingRange[] | null | undefined,
): monaco.languages.FoldingRange[] {
	return (
		ranges?.map(range => ({
			start: range.startLine + 1,
			end: range.endLine + 1,
			kind: range.kind ? new monaco.languages.FoldingRangeKind(range.kind) : undefined,
		})) ?? []
	);
}

export function asReferences(
	references: ls.Location[] | null | undefined,
): monaco.languages.Location[] {
	return references?.map(ref => asLocation(ref)) ?? [];
}

export function asDocumentHighlights(
	highlights: ls.DocumentHighlight[],
): monaco.languages.DocumentHighlight[] {
	return highlights.map(highlight => ({
		range: asRange(highlight.range),
		kind: asDocumentHighlightKind(highlight.kind),
	}));
}

function asDocumentHighlightKind(
	kind: ls.DocumentHighlightKind | undefined,
): monaco.languages.DocumentHighlightKind {
	switch (kind) {
		case ls.DocumentHighlightKind.Read:
			return monaco.languages.DocumentHighlightKind.Read;
		case ls.DocumentHighlightKind.Write:
			return monaco.languages.DocumentHighlightKind.Write;
		default:
			return monaco.languages.DocumentHighlightKind.Text;
	}
}

export function asRenameLocation(
	location: { range: ls.Range; placeholder: string } | undefined,
	position: monaco.Position,
): monaco.languages.RenameLocation & monaco.languages.Rejection {
	return location
		? { range: asRange(location.range), text: location.placeholder }
		: {
				range: monaco.Range.fromPositions(position),
				text: "",
				rejectReason: "This element cannot be renamed.",
			};
}

function asLocation(location: ls.Location): monaco.languages.Location {
	return {
		uri: monaco.Uri.parse(location.uri),
		range: asRange(location.range),
	};
}

export function asWorkspaceEdit(
	edit: ls.WorkspaceEdit | null | undefined,
): monaco.languages.WorkspaceEdit | undefined {
	if (!edit) {
		return undefined;
	}
	const edits: monaco.languages.IWorkspaceTextEdit[] = [];

	if (edit.changes) {
		for (const [uri, textEdits] of Object.entries(edit.changes)) {
			for (const textEdit of textEdits) {
				edits.push({
					resource: monaco.Uri.parse(uri),
					versionId: undefined, // Version ID is not available from LSP, Monaco will handle it
					textEdit: {
						range: asRange(textEdit.range),
						text: textEdit.newText,
					},
				});
			}
		}
	}

	return {
		edits,
	};
}

export function asCodeActionList(
	codeActions: ls.CodeAction[] | null | undefined,
): monaco.languages.CodeActionList | null {
	if (!codeActions) {
		return null;
	}

	const actions: monaco.languages.CodeAction[] = codeActions.map(codeAction => {
		const action: monaco.languages.CodeAction = {
			title: codeAction.title,
			kind: codeAction.kind,
			diagnostics: codeAction.diagnostics?.map(d => {
				const range = asRange(d.range);
				return {
					severity: asSeverity(d.severity),
					startLineNumber: range.startLineNumber,
					startColumn: range.startColumn,
					endLineNumber: range.endLineNumber,
					endColumn: range.endColumn,
					message: ls.Diagnostic.getMessageString(d),
					code: typeof d.code === "string" ? d.code : String(d.code || ""),
					source: d.source,
				};
			}),
			edit: codeAction.edit ? asWorkspaceEdit(codeAction.edit) || undefined : undefined,
			command: codeAction.command as monaco.languages.Command | undefined,
			isPreferred: codeAction.isPreferred,
			disabled: codeAction.disabled?.reason,
		};

		return action;
	});

	return {
		actions,
		dispose: () => {},
	};
}

export function asColorInformation(
	colorInfo: ls.ColorInformation[] | null | undefined,
): monaco.languages.IColorInformation[] {
	if (!colorInfo) {
		return [];
	}

	return colorInfo.map(c => ({
		range: asRange(c.range),
		color: c.color,
	}));
}

export function asColorPresentations(
	presentations: ls.ColorPresentation[] | null | undefined,
): monaco.languages.IColorPresentation[] {
	if (!presentations) {
		return [];
	}

	return presentations.map(presentation => ({
		label: presentation.label,
		textEdit: presentation.textEdit
			? {
					range: asRange(presentation.textEdit.range),
					text: presentation.textEdit.newText,
				}
			: undefined,
		additionalTextEdits: presentation.additionalTextEdits?.map(edit => ({
			range: asRange(edit.range),
			text: edit.newText,
		})),
	}));
}

function asSeverity(severity?: number): monaco.MarkerSeverity {
	// LSP DiagnosticSeverity: Error=1, Warning=2, Information=3, Hint=4
	// Monaco MarkerSeverity: Error=8, Warning=4, Info=2, Hint=1
	switch (severity) {
		case 1:
			return monaco.MarkerSeverity.Error;
		case 2:
			return monaco.MarkerSeverity.Warning;
		case 3:
			return monaco.MarkerSeverity.Info;
		case 4:
			return monaco.MarkerSeverity.Hint;
		default:
			return monaco.MarkerSeverity.Error;
	}
}

function asCompletionItemKind(kind: number): monaco.languages.CompletionItemKind {
	// LSP and Monaco use the same numeric values, but we'll map them explicitly
	return kind as monaco.languages.CompletionItemKind;
}

function asDocumentation(
	documentation?: string | { value: string; kind?: string },
): monaco.IMarkdownString | string | undefined {
	if (!documentation) {
		return undefined;
	}

	if (typeof documentation === "string") {
		return documentation;
	}

	if (documentation.kind === "markdown") {
		return { value: documentation.value };
	}

	return documentation.value;
}

function asHoverContents(
	contents:
		| string
		| Array<{ value: string; kind?: string } | string>
		| { value: string; kind?: string },
): monaco.IMarkdownString[] {
	if (typeof contents === "string") {
		return [{ value: contents }];
	}

	if (Array.isArray(contents)) {
		return contents.map(c => {
			if (typeof c === "string") {
				return { value: c };
			}
			return {
				value: c.kind === "markdown" ? c.value : c.value,
			};
		});
	}

	return [{ value: contents.kind === "markdown" ? contents.value : contents.value }];
}
