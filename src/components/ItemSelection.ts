import { h } from "../dom.js";

import Dropdown from "./Dropdown.js";

export type TItem = string;

export interface ItemSelectionProps {
	defaultItem: TItem | undefined;
	possibleItems: TItem[];
	onChangeItem(this: void, item: TItem): void;

	label: string;
	selectionClassName?: string;
}

export default function ItemSelection({
	defaultItem,
	possibleItems,
	onChangeItem,
	label,
	selectionClassName,
}: ItemSelectionProps) {
	let currentSelection = defaultItem;
	const selection = h("span", selectionClassName ? { class: selectionClassName } : {});
	selection.textContent = currentSelection || "";

	const handleChange = (newItem: TItem) => {
		if (currentSelection === undefined || newItem !== currentSelection) {
			onChangeItem(newItem);
			currentSelection = newItem;
			selection.textContent = newItem;
		}
	};

	if (import.meta.env.DEV) {
		console.assert(!!label);
	}

	return Dropdown(
		[`${label} `, selection],
		possibleItems.map(e => ({ display: e, onClick: () => handleChange(e) })),
	);
}
