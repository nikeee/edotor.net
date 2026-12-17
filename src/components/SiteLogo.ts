import { h } from "../dom.js";

export default function SiteLogo() {
	// E.||
	return h(
		"span",
		{ style: "color: #fff" },
		"E",
		h("span", { style: "color: #808080" }, "dot"),
		"or",
	);
}
