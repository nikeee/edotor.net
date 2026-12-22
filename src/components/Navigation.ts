import { h } from "../dom.js";
import { samples } from "../samples/index.js";
import { type ThemePreference, themePreferences } from "../theme.js";
import { displayFormats, type ExportableFormat } from "../viz.js";

import { ThemeIcon } from "./Icons.js";
import ItemMenu from "./ItemMenu.js";
import SiteLogo from "./SiteLogo.js";
import TooltipButton from "./TooltipButton.js";

import "./Navigation.css";

const themeItems = themePreferences.map(preference => ({
	value: preference,
	display: preference[0]!.toUpperCase() + preference.slice(1),
}));

const openLink = (url: string) => () => {
	window.open(url, "_blank", "noopener,noreferrer");
};

export type NavigationProps = {
	loadSample: (sampleName: string) => void;
	exportAs: (format: ExportableFormat) => void;

	currentTheme: ThemePreference;
	changeTheme: (theme: ThemePreference) => void;

	share: () => boolean;
};

export default function Navigation({
	loadSample,
	exportAs,
	currentTheme,
	changeTheme,
	share,
}: NavigationProps) {
	let themeIcon = ThemeIcon(currentTheme);

	const element = h(
		"nav",
		{ class: "navbar" },
		h(
			"ul",
			{ class: "menu-bar" },
			h("li", {}, SiteLogo()),
			ItemMenu({ onClickItem: loadSample, items: samples, label: ["Samples"] }),
			ItemMenu({ onClickItem: exportAs, items: displayFormats, label: ["Export"] }),
			ItemMenu({
				onClickItem: open => open(),
				items: [
					{
						display: "Graphviz documentation",
						value: openLink("https://www.graphviz.org/documentation/"),
					},
					{
						display: "Report an issue",
						value: openLink("https://github.com/nikeee/edotor.net/issues"),
					},
				],
				label: ["Help"],
			}),
		),
		h(
			"ul",
			{ class: "menu-bar" },
			ItemMenu({ onClickItem: changeTheme, items: themeItems, label: [themeIcon] }),
			h(
				"li",
				{},
				...TooltipButton({
					onClick: share,
					title: "Link copied",
					children: ["Copy link"],
				}),
			),
		),
	);

	return {
		element,
		setTheme(preference: ThemePreference) {
			const newIcon = ThemeIcon(preference);
			themeIcon.replaceWith(newIcon);
			themeIcon = newIcon;
		},
	};
}
