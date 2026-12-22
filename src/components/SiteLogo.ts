import { h } from "../dom.js";

export default function SiteLogo() {
	return h(
		"a",
		{ class: "navbar-brand", href: "//edotor.net", "aria-label": "Edotor" },
		h("img", { src: "/favicon/icon.svg", alt: "", width: "18", height: "18" }),
		h("span", { class: "wide-only" }, "Edotor"),
	);
}
