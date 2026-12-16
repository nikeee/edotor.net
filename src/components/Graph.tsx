import { Component, createRef } from "react";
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

// Thanks to mdaines for providing a react sample
type GraphState = ErrorState | RenderingState | EmptyState;

type ErrorState = {
	element?: undefined;
	error: string;
};
type RenderingState = {
	element: RenderResult;
	error?: undefined;
};
type EmptyState = {
	element?: undefined;
	error?: undefined;
};

const emptyState = {
	element: undefined,
	error: undefined,
} satisfies EmptyState;

function isRenderingState(s: GraphState): s is RenderingState {
	if (s.error !== undefined) {
		return false;
	}

	const e = s.element;
	if (e === undefined) {
		return false;
	}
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

export default class Graph extends Component<GraphProps, GraphState> {
	#containerRef = createRef<HTMLDivElement>();
	#panZoomContainer: SvgPanZoom.Instance | undefined;

	state: GraphState = emptyState;

	async #updateGraph(): Promise<void> {
		const { dotSrc, format, engine, theme } = this.props;

		// If the input is empty (or only whitespace), render nothing.
		if (!dotSrc.match(/\S+/)) {
			this.setState(emptyState);
			return;
		}

		let element: RenderResult;
		try {
			element = await renderElement(dotSrc, format, engine, theme);
		} catch (e: any) {
			this.setState({ error: e.message });
			return;
		}
		if (element) {
			this.setState({ element });
		} else {
			this.setState({ error: "Graph could not be rendered" });
		}
	}

	componentDidMount() {
		void this.#updateGraph().catch(() => {}); // no awaiting promise here
	}
	componentWillUnmount() {
		this.#destroyCurrentZoomContainer();
	}

	#destroyCurrentZoomContainer() {
		this.#panZoomContainer?.destroy();
	}

	componentDidUpdate(prevProps: GraphProps, prevState: GraphState) {
		const { dotSrc, format, engine, theme } = this.props;

		if (
			dotSrc !== prevProps.dotSrc ||
			format !== prevProps.format ||
			engine !== prevProps.engine ||
			theme !== prevProps.theme
		) {
			void this.#updateGraph().catch(() => {}); // no awaiting promise here
		}

		const state = this.state;
		if (state.element !== prevState.element && this.#containerRef.current) {
			const container = this.#containerRef.current;
			removeChildren(container);

			if (isRenderingState(state)) {
				// It is important to add the element before creating the zoom container
				container.appendChild(state.element);

				const zoomContainer = createZoomWrapper(state.element);
				zoomContainer.zoom(0.8);

				this.#destroyCurrentZoomContainer();
				this.#panZoomContainer = zoomContainer;
			}
		}
	}

	render() {
		return <div className="graph" ref={this.#containerRef} />;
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
