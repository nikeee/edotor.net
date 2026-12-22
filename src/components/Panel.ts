import { h } from "../dom.js";

/** Fills a pane with a header and returns the space below it. */
export default function Panel(pane: HTMLElement, title: string, ...actions: HTMLLIElement[]) {
	const body = h("div", { class: "panel-body" });
	pane.append(
		h(
			"div",
			{ class: "panel-header" },
			h("h2", { class: "panel-title" }, title),
			...(actions.length > 0 ? [h("ul", { class: "menu-bar" }, ...actions)] : []),
		),
		body,
	);
	return body;
}
