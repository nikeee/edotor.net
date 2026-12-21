import { h } from "../dom.js";
import type { SupportedEngine } from "../rendering";
import { samples } from "../samples/index.js";
import { type ThemePreference, themePreferences } from "../theme.js";
import { displayFormats, type ExportableFormat, supportedEngines } from "../viz.js";

import { DownloadIcon, ThemeIcon } from "./Icons.js";
import ItemMenu from "./ItemMenu.js";
import ItemSelection from "./ItemSelection.js";
import SiteLogo from "./SiteLogo.js";
import TooltipButton from "./TooltipButton.js";
import Version from "./Version.js";

import "./Navigation.css";

const themeItems = themePreferences.map(preference => ({
	value: preference,
	display: preference,
}));

const navbarId = "navbar-content";

export type NavigationProps = {
	loadSample: (sampleName: string) => void;
	exportAs: (format: ExportableFormat) => void;

	currentEngine: SupportedEngine;
	changeEngine: (engine: SupportedEngine) => void;

	currentTheme: ThemePreference;
	changeTheme: (theme: ThemePreference) => void;

	share: () => boolean;
};

export default function Navigation({
	loadSample,
	exportAs,
	currentEngine,
	changeEngine,
	currentTheme,
	changeTheme,
	share,
}: NavigationProps) {
	let themeIcon = ThemeIcon(currentTheme);

	const toggler = h(
		"button",
		{
			class: "navbar-toggler",
			type: "button",
			"aria-label": "Toggle navigation",
			"aria-controls": navbarId,
			"aria-expanded": "false",
			onclick: () => {
				toggler.ariaExpanded = String(toggler.ariaExpanded !== "true");
			},
		},
		h("span", { class: "navbar-toggler-icon" }),
	);

	const element = h(
		"nav",
		{ class: "navbar" },
		h("a", { class: "navbar-brand", href: "//edotor.net" }, SiteLogo()),

		toggler,

		h(
			"div",
			{ class: "navbar-collapse", id: navbarId },
			h(
				"ul",
				{ class: "navbar-nav" },
				ItemMenu({ onClickItem: loadSample, items: samples, label: ["Load Sample"] }),

				ItemMenu({
					onClickItem: exportAs,
					items: displayFormats,
					label: [DownloadIcon(), " Download"],
				}),

				ItemSelection({
					onChangeItem: changeEngine as (engine: string) => void,
					defaultItem: currentEngine,
					possibleItems: supportedEngines,
					label: "Engine:",
					selectionClassName: "engine",
				}),

				ItemMenu({
					onClickItem: changeTheme,
					items: themeItems,
					label: [
						themeIcon,
						// The collapsed menu is a vertical list, where a lone icon looks lost
						h("span", { class: "navbar-collapsed-only" }, " Theme"),
					],
				}),
			),
		),

		h(
			"a",
			{
				class: "nav-link external-link",
				target: "_blank",
				rel: "noopener noreferrer",
				href: "//www.graphviz.org/documentation/",
			},
			"Docs",
		),

		h(
			"a",
			{
				class: "nav-link external-link",
				target: "_blank",
				rel: "noopener noreferrer",
				href: "//github.com/nikeee/edotor.net",
			},
			"Issues",
		),
		...(import.meta.env.DEV ? [Version()] : []),

		...TooltipButton({
			onClick: share,
			title: "Link copied to clipboard!",
			children: ["Copy Share Link"],
		}),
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
