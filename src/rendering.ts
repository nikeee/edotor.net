import { instance, type Viz } from "@viz-js/viz";

import type { FileSaver } from "./FileSaver.js";
import type { Theme } from "./theme.js";
import { assertNever } from "./utils.js";

const viz = instance();

export type SupportedFormat = "svg" | "png";
export type SupportedEngine = "circo" | "dot" | "fdp" | "neato" | "osage" | "twopi";
export type RenderResult = SVGSVGElement | HTMLImageElement;

// Replaces Graphviz' black-on-white defaults. Colors set in the DOT source still take precedence.
const darkForeground = "#dee2e6";
const darkDefaults = { color: darkForeground, fontcolor: darkForeground };
const darkRenderOptions = {
	graphAttributes: { ...darkDefaults, bgcolor: "transparent" },
	nodeAttributes: darkDefaults,
	edgeAttributes: darkDefaults,
};

const colorParser = document.createElement("canvas").getContext("2d")!;

function isLightColor(color: string): boolean {
	// A canvas normalizes every opaque CSS color to "#rrggbb". Anything else ("none", gradients) keeps the black.
	colorParser.fillStyle = "#000000";
	colorParser.fillStyle = color;
	const rgb = Number.parseInt(String(colorParser.fillStyle).slice(1), 16);
	const brightness = (rgb >> 16) * 0.299 + ((rgb >> 8) & 0xff) * 0.587 + (rgb & 0xff) * 0.114;
	return brightness > 128;
}

/**
 * Checks a point against the bounding box of a shape.
 * Reads the attributes Graphviz emits, as the SVG is not attached to a document yet.
 */
function containsPoint(shape: Element, x: number, y: number): boolean {
	if (shape.tagName === "ellipse") {
		const attribute = (name: string) => Number(shape.getAttribute(name));
		return (
			Math.abs(x - attribute("cx")) <= attribute("rx") &&
			Math.abs(y - attribute("cy")) <= attribute("ry")
		);
	}
	// Polygon points and path data are both lists of absolute x,y pairs
	const geometry = shape.getAttribute("points") ?? shape.getAttribute("d") ?? "";
	const coordinates = geometry.match(/-?[\d.]+/g)?.map(Number) ?? [];
	const xs = coordinates.filter((_, i) => i % 2 === 0);
	const ys = coordinates.filter((_, i) => i % 2 === 1);
	return (
		x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys)
	);
}

/**
 * The light default font color is unreadable on a light fill, so these labels get Graphviz' regular black back.
 */
function restoreLabelContrast(svg: SVGSVGElement): SVGSVGElement {
	for (const group of svg.querySelectorAll("g.node, g.cluster")) {
		const shape = group.querySelector("ellipse, polygon, path");
		const fill = shape?.getAttribute("fill");
		if (!shape || !fill || !isLightColor(fill)) {
			continue;
		}
		for (const label of group.querySelectorAll(`text[fill="${darkForeground}"]`)) {
			// An xlabel sits next to the shape, on the dark background
			const x = Number(label.getAttribute("x"));
			const y = Number(label.getAttribute("y"));
			if (containsPoint(shape, x, y)) {
				label.setAttribute("fill", "black");
			}
		}
	}
	return svg;
}

function renderSvg(v: Viz, dotSrc: string, engine: SupportedEngine, theme: Theme): SVGSVGElement {
	return theme === "dark"
		? restoreLabelContrast(v.renderSVGElement(dotSrc, { engine, ...darkRenderOptions }))
		: v.renderSVGElement(dotSrc, { engine });
}

export async function renderElement(
	dotSrc: string,
	format: "svg",
	engine: SupportedEngine,
	theme?: Theme,
): Promise<SVGSVGElement>;
export async function renderElement(
	dotSrc: string,
	format: "png",
	engine: SupportedEngine,
	theme?: Theme,
): Promise<HTMLImageElement>;
export async function renderElement(
	dotSrc: string,
	format: SupportedFormat,
	engine: SupportedEngine,
	theme?: Theme,
): Promise<RenderResult>;
export async function renderElement(
	dotSrc: string,
	format: SupportedFormat,
	engine: SupportedEngine,
	theme: Theme = "light",
): Promise<RenderResult> {
	const v = await viz;
	switch (format) {
		case "svg":
			return renderSvg(v, dotSrc, engine, theme);
		case "png":
			return await svgToPng(renderSvg(v, dotSrc, engine, theme));
		// TODO: JPG?
		default:
			return assertNever(format);
	}
}

async function svgToPng(svg: SVGSVGElement): Promise<HTMLImageElement> {
	const svgImage = new Image();
	svgImage.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.outerHTML)}`;
	await svgImage.decode();

	const scale = 2;
	const canvas = document.createElement("canvas");
	canvas.width = svgImage.width * scale;
	canvas.height = svgImage.height * scale;

	const context = canvas.getContext("2d");
	if (!context) {
		throw new Error("Failed to get 2D context from canvas");
	}
	context.drawImage(svgImage, 0, 0, canvas.width, canvas.height);

	const png = new Image();
	png.src = canvas.toDataURL("image/png");
	await png.decode();
	return png;
}

export interface ExportOptions {
	engine: SupportedEngine;
}

export async function exportAs(
	dotSrc: string,
	format: SupportedFormat,
	options: ExportOptions,
	saver: FileSaver,
	fileName = "graph",
): Promise<void> {
	const totalFileName = `${fileName}.${format.toLowerCase()}`;

	const element = await renderElement(dotSrc, format, options.engine);

	if (isSVGElement(element)) {
		const svgData = `<?xml version="1.0" encoding="UTF-8" ?>\n${element.outerHTML}`;
		saver.save(svgData, totalFileName);
		return;
	}

	const _imageElement = await renderElement(dotSrc, format, options.engine);
	saver.saveImage(element, totalFileName);
}

export function saveSource(dotSrc: string, saver: FileSaver, fileName = "graph") {
	saver.save(dotSrc, `${fileName}.gv`);
}

const isSVGElement = (r: RenderResult): r is SVGSVGElement => r instanceof SVGSVGElement;
