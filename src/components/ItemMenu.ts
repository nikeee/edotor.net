import { h } from "../dom.js";

export interface ItemMenuItem<T> {
	value: T;
	display: string;
}

export interface ItemMenuProps<T> {
	items: readonly ItemMenuItem<T>[];
	onClickItem(item: ItemMenuItem<T>["value"]): void;
	label: (Node | string)[];
}
export default function ItemMenu<TItem>(props: ItemMenuProps<TItem>) {
	return h(
		"li",
		{ class: "nav-item dropdown" },
		h(
			"button",
			{
				type: "button",
				class: "nav-link dropdown-toggle",
				"data-bs-toggle": "dropdown",
				"aria-haspopup": "true",
			},
			...props.label,
		),
		h(
			"div",
			{ class: "dropdown-menu" },
			...props.items.map(item =>
				h(
					"button",
					{
						type: "button",
						class: "dropdown-item",
						onclick: () => props.onClickItem(item.value),
					},
					item.display,
				),
			),
		),
	);
}
