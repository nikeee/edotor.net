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

	const element = h(
		"nav",
		{ class: "navbar navbar-expand-md navbar-dark bg-dark mb-0" },
		h(
			"div",
			{ class: "container-fluid" },
			h("a", { class: "navbar-brand", href: "//edotor.net" }, SiteLogo()),

			h(
				"button",
				{
					class: "navbar-toggler",
					type: "button",
					"data-bs-toggle": "collapse",
					"data-bs-target": `#${navbarId}`,
				},
				h("span", { class: "navbar-toggler-icon" }),
			),

			h(
				"div",
				{ class: "collapse navbar-collapse", id: navbarId },
				h(
					"ul",
					{ class: "navbar-nav me-auto" },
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
							h("span", { class: "d-md-none" }, " Theme"),
						],
					}),
				),
			),

			h(
				"div",
				{ class: "nav-item navbar-nav" },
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
			),

			h(
				"div",
				{ class: "nav-item navbar-nav" },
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
			),

			h(
				"div",
				{ class: "btn-group btn-group-sm" },
				TooltipButton({
					onClick: share,
					title: "Link copied to clipboard!",
					className: "btn-secondary",
					children: ["Copy Share Link"],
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
