import { h } from "../dom.js";

import Dropdown from "./Dropdown.js";

export interface ItemSelectionProps<T extends string> {
	defaultItem: T;
	possibleItems: readonly T[];
	/** Short explanation for each item */
	details: Record<T, string>;
	onChangeItem(this: void, item: T): void;

	/** Shown in front of the selected item */
	label: string;
	className: string;
}

export default function ItemSelection<T extends string>({
	defaultItem,
	possibleItems,
	details,
	onChangeItem,
	label,
	className,
}: ItemSelectionProps<T>) {
	let currentSelection = defaultItem;
	const selection = h("span");

	const element = Dropdown(
		[h("span", { class: "muted" }, `${label} `), selection],
		possibleItems.map(item => ({
			display: item,
			detail: details[item],
			onClick: () => {
				if (item !== currentSelection) {
					onChangeItem(item);
					currentSelection = item;
					showSelection();
				}
			},
		})),
		className,
	);

	const buttons = element.querySelectorAll(".dropdown-item");
	const showSelection = () => {
		selection.textContent = currentSelection;
		buttons.forEach((button, i) => {
			button.ariaCurrent = String(possibleItems[i] === currentSelection);
		});
	};
	showSelection();

	return element;
}
