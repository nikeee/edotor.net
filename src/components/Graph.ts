import svgPanZoom from "svg-pan-zoom";

import {
	type RenderResult,
	renderElement,
	type SupportedEngine,
	type SupportedFormat,
} from "../rendering.js";
import type { Theme } from "../theme.js";
import { removeChildren } from "../utils.js";

import "./Graph.css";

function isValidRendering(e: RenderResult): boolean {
	// Dirty hack to catch erroneous XML/SVGs by Viz.js (Chrome and Firefox output behave differently)
	return (
		!e.innerHTML.includes("<parsererror") && // Chrome
		!e.innerHTML.includes("<sourcetext")
	); // Firefox
}

export type GraphProps = {
	dotSrc: string;
	format: SupportedFormat;
	engine: SupportedEngine;
	theme: Theme;
};

// Thanks to mdaines for providing a sample
export default class Graph {
	readonly element = document.createElement("div");
	#props: GraphProps | undefined;
	#renderedElement: RenderResult | undefined;
	#panZoomContainer: SvgPanZoom.Instance | undefined;

	constructor() {
		this.element.className = "graph";
		new ResizeObserver(() => this.#resize()).observe(this.element);
	}

	update(props: GraphProps) {
		const prevProps = this.#props;
		this.#props = props;
		if (
			prevProps === undefined ||
			props.dotSrc !== prevProps.dotSrc ||
			props.format !== prevProps.format ||
			props.engine !== prevProps.engine ||
			props.theme !== prevProps.theme
		) {
			void this.#updateGraph(props).catch(() => {}); // no awaiting promise here
		}
	}

	async #updateGraph({ dotSrc, format, engine, theme }: GraphProps): Promise<void> {
		// If the input is empty (or only whitespace), render nothing.
		if (!dotSrc.match(/\S+/)) {
			this.#show(undefined);
			return;
		}

		let element: RenderResult;
		try {
			element = await renderElement(dotSrc, format, engine, theme);
		} catch {
			this.#show(undefined);
			return;
		}
		this.#show(element || undefined);
	}

	#show(element: RenderResult | undefined) {
		if (element === this.#renderedElement) {
			return;
		}
		this.#renderedElement = element;

		const container = this.element;
		removeChildren(container);
		this.#panZoomContainer?.destroy();
		this.#panZoomContainer = undefined;

		if (element && isValidRendering(element)) {
			// It is important to add the element before creating the zoom container
			container.appendChild(element);

			const zoomContainer = createZoomWrapper(element);
			zoomContainer.zoom(0.8);

			this.#panZoomContainer = zoomContainer;
		}
	}

	/** Scales the graph with its container and keeps the same part of it in the center */
	#resize() {
		const panZoom = this.#panZoomContainer;
		// The scale would be lost if the pane is closed completely
		if (!panZoom || !this.element.clientWidth || !this.element.clientHeight) {
			return;
		}
		const zoom = panZoom.getZoom();
		const pan = panZoom.getPan();
		const before = panZoom.getSizes();

		panZoom.resize();
		// Relative to the size at which the graph fits, which has just changed
		panZoom.zoom(zoom);

		const after = panZoom.getSizes();
		const scale = after.realZoom / before.realZoom;
		panZoom.pan({
			x: after.width / 2 - (before.width / 2 - pan.x) * scale,
			y: after.height / 2 - (before.height / 2 - pan.y) * scale,
		});
	}
}

const createZoomWrapper = (child: RenderResult) =>
	svgPanZoom(child, {
		zoomEnabled: true,
		controlIconsEnabled: false,
		fit: true,
		center: true,
		minZoom: 0.001,
		maxZoom: 200,
		zoomScaleSensitivity: 0.5,
	});
