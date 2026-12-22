type Rgb = [number, number, number];

/** Body background of the dark theme (see index.css), which shows through the transparent graph */
const pageBackground: Rgb = [0x1e, 0x1e, 0x1e];
const lightInk = "#d4d4d4";
/** For lines that run across light and dark backgrounds alike, like an edge between two white clusters */
const mixedInk = "#888888";

const colorParser = document.createElement("canvas").getContext("2d")!;

function parseColor(color: string): { rgb: Rgb; alpha: number } | undefined {
	if (!CSS.supports("color", color)) {
		return undefined;
	}
	colorParser.fillStyle = color;
	// The canvas normalizes to "#rrggbb", or to "rgba(r, g, b, a)" for translucent colors
	const normalized = String(colorParser.fillStyle);
	if (normalized.startsWith("#")) {
		const value = Number.parseInt(normalized.slice(1), 16);
		return { rgb: [value >> 16, (value >> 8) & 0xff, value & 0xff], alpha: 1 };
	}
	const [r = 0, g = 0, b = 0, alpha = 1] = normalized.match(/[\d.]+/g)?.map(Number) ?? [];
	return { rgb: [r, g, b], alpha };
}

const isBlack = (color: string) => parseColor(color)?.rgb.every(c => c === 0) ?? false;

const isLight = ([r, g, b]: Rgb) => r * 0.299 + g * 0.587 + b * 0.114 > 128;

const blend = (top: Rgb, alpha: number, bottom: Rgb) =>
	top.map((c, i) => c * alpha + bottom[i]! * (1 - alpha)) as Rgb;

/** Resolves a plain color, or the average of a gradient's stops for "url(#id)" */
function resolveFill(svg: SVGSVGElement, fill: string): { rgb: Rgb; alpha: number } | undefined {
	const gradientId = fill.match(/^url\(#(.+)\)$/)?.[1];
	if (!gradientId) {
		return parseColor(fill);
	}
	const stops = [...svg.querySelectorAll(`[id="${gradientId}"] stop`)].flatMap(stop => {
		// Graphviz writes "stop-color:white;stop-opacity:1.0;" into the style attribute
		const style = stop.getAttribute("style") ?? "";
		const color = parseColor(style.match(/stop-color:\s*([^;]+)/)?.[1] ?? "");
		const opacity = Number(style.match(/stop-opacity:\s*([^;]+)/)?.[1] ?? 1);
		return color ? [{ rgb: color.rgb, alpha: color.alpha * opacity }] : [];
	});
	if (stops.length === 0) {
		// Unknown fill: treat it as light, which keeps the black that Graphviz chose for it
		return { rgb: [255, 255, 255], alpha: 1 };
	}
	const average = (pick: (stop: (typeof stops)[number]) => number) =>
		stops.reduce((sum, stop) => sum + pick(stop), 0) / stops.length;
	return {
		rgb: [average(s => s.rgb[0]), average(s => s.rgb[1]), average(s => s.rgb[2])],
		alpha: average(s => s.alpha),
	};
}

const coordinatesOf = (element: Element, attribute: string): [number, number][] => {
	// Polygon points and Graphviz' path data are both lists of absolute x,y pairs
	const numbers =
		element
			.getAttribute(attribute)
			?.match(/-?[\d.]+/g)
			?.map(Number) ?? [];
	const points: [number, number][] = [];
	for (let i = 0; i + 1 < numbers.length; i += 2) {
		points.push([numbers[i]!, numbers[i + 1]!]);
	}
	return points;
};

const numberAttribute = (element: Element, name: string) => Number(element.getAttribute(name));

/** Points at which an element meets what lies beneath it */
function samplePoints(element: Element): [number, number][] {
	switch (element.tagName) {
		case "text": {
			// The anchor is on the baseline, so move up into the glyphs
			const fontSize = numberAttribute(element, "font-size") || 14;
			return [
				[numberAttribute(element, "x"), numberAttribute(element, "y") - fontSize * 0.3],
			];
		}
		case "ellipse":
			return [[numberAttribute(element, "cx"), numberAttribute(element, "cy")]];
		case "path": {
			// Add midpoints, as the control points of a long edge may all sit at its ends
			const points = coordinatesOf(element, "d");
			return points.flatMap(([x, y], i) => {
				const [nextX, nextY] = points[i + 1] ?? [x, y];
				return [
					[x, y],
					[(x + nextX) / 2, (y + nextY) / 2],
				] as [number, number][];
			});
		}
		default:
			return coordinatesOf(element, "points");
	}
}

function containsPoint(element: Element): (x: number, y: number) => boolean {
	if (element.tagName === "ellipse") {
		const [cx, cy, rx, ry] = ["cx", "cy", "rx", "ry"].map(n => numberAttribute(element, n));
		return (x, y) => ((x - cx!) / rx!) ** 2 + ((y - cy!) / ry!) ** 2 <= 1.0001;
	}
	const points = samplePoints(element);
	const xs = points.map(p => p[0]);
	const ys = points.map(p => p[1]);
	const [minX, maxX, minY, maxY] = [
		Math.min(...xs),
		Math.max(...xs),
		Math.min(...ys),
		Math.max(...ys),
	];
	return (x, y) => x >= minX && x <= maxX && y >= minY && y <= maxY;
}

/**
 * Graphviz draws black on white. On the dark page, black lines and labels become light,
 * unless they sit on a light fill like a filled node, a cluster or a table cell.
 * Every other color is kept as written in the DOT source.
 */
export function adaptToDarkBackground(svg: SVGSVGElement): SVGSVGElement {
	// Graphviz paints a white background unless the DOT source picks another bgcolor. Let the page show through.
	const background = svg.querySelector(":scope > g.graph > polygon");
	const backgroundColor = parseColor(background?.getAttribute("fill") ?? "none");
	if (backgroundColor?.alpha === 1 && backgroundColor.rgb.every(c => c === 255)) {
		background!.setAttribute("fill", "none");
	}

	// Filled shapes in paint order, so the last match is the one on top
	const regions: { contains: (x: number, y: number) => boolean; rgb: Rgb }[] = [];
	const backgroundAt = (x: number, y: number) =>
		regions.findLast(region => region.contains(x, y))?.rgb ?? pageBackground;

	for (const element of svg.querySelectorAll("ellipse, polygon, polyline, path, text")) {
		const points = samplePoints(element);
		const lightCount = points.filter(([x, y]) => isLight(backgroundAt(x, y))).length;
		const ink =
			lightCount === points.length ? undefined : lightCount === 0 ? lightInk : mixedInk;

		if (ink) {
			if (element.tagName === "text") {
				// Text without a fill is black
				if (isBlack(element.getAttribute("fill") ?? "black")) {
					element.setAttribute("fill", ink);
				}
			} else {
				for (const attribute of ["fill", "stroke"]) {
					if (isBlack(element.getAttribute(attribute) ?? "none")) {
						element.setAttribute(attribute, ink);
					}
				}
			}
		}

		// Arrowheads are filled too, but nothing is drawn on top of them
		if (element.tagName === "text" || element.closest("g.edge")) {
			continue;
		}
		const fill = resolveFill(svg, element.getAttribute("fill") ?? "none");
		if (!fill || fill.alpha === 0) {
			continue;
		}
		const opacity = fill.alpha * Number(element.getAttribute("fill-opacity") ?? 1);
		const contains = containsPoint(element);
		const [x, y] = points[0] ?? [0, 0];
		regions.push({ contains, rgb: blend(fill.rgb, opacity, backgroundAt(x, y)) });
	}
	return svg;
}
