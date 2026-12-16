import type { ThemePreference } from "../theme.js";

// Icon paths are taken from Feather (https://feathericons.com), like arrow-up-right.svg

type IconProps = {
	/** Accessible name and tooltip. Without it, the icon is treated as decoration. */
	title?: string;
	children: React.ReactNode;
};

function Icon({ title, children }: IconProps) {
	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			style={{ verticalAlign: "-0.125em" }}
			role={title ? "img" : undefined}
			aria-hidden={title ? undefined : true}
		>
			{title && <title>{title}</title>}
			{children}
		</svg>
	);
}

export function DownloadIcon() {
	return (
		<Icon>
			<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
			<polyline points="7 10 12 15 17 10" />
			<line x1="12" y1="15" x2="12" y2="3" />
		</Icon>
	);
}

const themeIconPaths: Record<ThemePreference, React.ReactNode> = {
	light: (
		<>
			<circle cx="12" cy="12" r="5" />
			<line x1="12" y1="1" x2="12" y2="3" />
			<line x1="12" y1="21" x2="12" y2="23" />
			<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
			<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
			<line x1="1" y1="12" x2="3" y2="12" />
			<line x1="21" y1="12" x2="23" y2="12" />
			<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
			<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
		</>
	),
	dark: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
	system: (
		<>
			<rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
			<line x1="8" y1="21" x2="16" y2="21" />
			<line x1="12" y1="17" x2="12" y2="21" />
		</>
	),
};

export function ThemeIcon({ preference }: { preference: ThemePreference }) {
	return <Icon title={`Theme: ${preference}`}>{themeIconPaths[preference]}</Icon>;
}
