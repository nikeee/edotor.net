import { h } from "../dom.js";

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

	return h(
		"li",
		{ class: "nav-item dropdown" },
		h(
			"span",
			{
				class: "nav-link dropdown-toggle",
				"data-bs-toggle": "dropdown",
				"aria-haspopup": "true",
			},
			`${label} `,
			selection,
		),
		h(
			"div",
			{ class: "dropdown-menu" },
			...possibleItems.map(e =>
				h(
					"button",
					{ class: "dropdown-item", type: "button", onclick: () => handleChange(e) },
					e,
				),
			),
		),
	);
}
