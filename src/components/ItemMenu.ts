import Dropdown from "./Dropdown.js";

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
	return Dropdown(
		props.label,
		props.items.map(item => ({
			display: item.display,
			onClick: () => props.onClickItem(item.value),
		})),
	);
}
