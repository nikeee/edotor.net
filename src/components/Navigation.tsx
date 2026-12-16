import { useId } from "react";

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
	const navbarId = useId();
	return (
		<nav className="navbar navbar-expand-md navbar-dark bg-dark mb-0">
			<div className="container-fluid">
				<a className="navbar-brand" href="//edotor.net">
					<SiteLogo />
				</a>

				<button
					className="navbar-toggler"
					type="button"
					data-bs-toggle="collapse"
					data-bs-target={`#${navbarId}`}
				>
					<span className="navbar-toggler-icon" />
				</button>

				<div className="collapse navbar-collapse" id={navbarId}>
					<ul className="navbar-nav me-auto">
						<ItemMenu onClickItem={loadSample} items={samples} label="Load Sample" />

						<ItemMenu
							onClickItem={exportAs}
							items={displayFormats}
							label={
								<>
									<DownloadIcon /> Download
								</>
							}
						/>

						<ItemSelection
							onChangeItem={changeEngine}
							defaultItem={currentEngine}
							possibleItems={supportedEngines}
							label="Engine:"
							selectionClassName="engine"
						/>

						<ItemMenu
							onClickItem={changeTheme}
							items={themeItems}
							label={
								<>
									<ThemeIcon preference={currentTheme} />
									{/* The collapsed menu is a vertical list, where a lone icon looks lost */}
									<span className="d-md-none"> Theme</span>
								</>
							}
						/>
					</ul>
				</div>

				<div className="nav-item navbar-nav">
					<a
						className="nav-link external-link"
						target="_blank"
						rel="noopener noreferrer"
						href="//www.graphviz.org/documentation/"
					>
						Docs
					</a>
				</div>

				<div className="nav-item navbar-nav">
					<a
						className="nav-link external-link"
						target="_blank"
						rel="noopener noreferrer"
						href="//github.com/nikeee/edotor.net"
					>
						Issues
					</a>
					{import.meta.env.DEV && <Version />}
				</div>

				<div className="btn-group btn-group-sm">
					<TooltipButton
						onClick={share}
						title="Link copied to clipboard!"
						className="btn-secondary"
					>
						Copy Share Link
					</TooltipButton>
				</div>
			</div>
		</nav>
	);
}
