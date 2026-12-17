import { Tooltip } from "bootstrap";

import { h } from "../dom.js";

export type TooltipButtonProps = {
	onClick: () => boolean;
	title?: string;
	className?: string;
	children?: (Node | string)[];
};

export default function TooltipButton({ onClick, title, className, children }: TooltipButtonProps) {
	let timeout: ReturnType<typeof setTimeout> | undefined;

	const button = h(
		"button",
		{
			class: `btn ${className ?? ""}`,
			type: "button",
			onclick: () => {
				const shouldShow = onClick();
				if (!shouldShow) {
					return;
				}

				tooltip.show();

				clearTimeout(timeout);
				timeout = setTimeout(() => {
					tooltip.hide();
				}, 2500);
			},
		},
		...(children ?? []),
	);

	const tooltip = new Tooltip(button, {
		trigger: "manual",
		title,
	});

	return button;
}
