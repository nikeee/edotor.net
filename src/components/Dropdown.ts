import { h } from "../dom.js";

export interface DropdownItem {
	display: string;
	/** Short explanation next to the name */
	detail?: string | undefined;
	onClick(): void;
}

export default function Dropdown(
	label: (Node | string)[],
	items: DropdownItem[],
	className?: string,
) {
	const menu = h(
		"div",
		{ class: "dropdown-menu", popover: "auto", onclick: () => menu.hidePopover() },
		...items.map(item =>
			h(
				"button",
				{ type: "button", class: "dropdown-item", onclick: () => item.onClick() },
				item.display,
				...(item.detail ? [" ", h("small", {}, item.detail)] : []),
			),
		),
	);

	const toggle = h("button", { type: "button", class: "nav-link dropdown-toggle" }, ...label);
	toggle.popoverTargetElement = menu;

	const onkeydown = (event: Event) => {
		const { key } = event as KeyboardEvent;
		if (key !== "ArrowDown" && key !== "ArrowUp") {
			return;
		}
		event.preventDefault();
		menu.showPopover();

		const buttons = [...menu.querySelectorAll("button")];
		const current = buttons.findIndex(button => button === document.activeElement);
		const next =
			key === "ArrowDown"
				? Math.min(current + 1, buttons.length - 1)
				: current < 0
					? buttons.length - 1
					: Math.max(current - 1, 0);
		buttons[next]?.focus();
	};

	return h("li", { class: `dropdown ${className ?? ""}`.trim(), onkeydown }, toggle, menu);
}
