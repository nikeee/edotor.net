import { h } from "../dom.js";

export type TooltipButtonProps = {
	onClick: () => boolean;
	title: string;
	children: (Node | string)[];
};

const tooltipId = "share-tooltip";

/** Returns the button and its tooltip, which have to be placed next to each other. */
export default function TooltipButton({ onClick, title, children }: TooltipButtonProps) {
	let timeout: ReturnType<typeof setTimeout> | undefined;

	const tooltip = h(
		"div",
		{ id: tooltipId, class: "tooltip", role: "tooltip", popover: "manual" },
		title,
	);

	const button = h(
		"button",
		{
			class: "btn",
			type: "button",
			onclick: () => {
				const shouldShow = onClick();
				if (!shouldShow) {
					return;
				}

				tooltip.showPopover();
				button.setAttribute("aria-describedby", tooltipId);

				clearTimeout(timeout);
				timeout = setTimeout(() => {
					tooltip.hidePopover();
					button.removeAttribute("aria-describedby");
				}, 2500);
			},
		},
		...children,
	);

	return [button, tooltip];
}
