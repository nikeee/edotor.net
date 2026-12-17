import { h } from "../dom.js";

/**
 * Two panes side by side with a draggable divider, which can also be moved with the keyboard.
 */

type Sizes = [left: number, right: number];

export type SplitPaneProps = {
	/** Size of the left pane in pixels or as a percentage like "50%" */
	defaultSize: number | string;
	/** Minimum size of the left pane in pixels */
	minSize: number;
	/** Called when the user moves the divider */
	onResize: (sizes: Sizes) => void;
};

/** The divider takes 1px in the layout, its larger hit area overlaps the panes */
const DIVIDER_SIZE = 1;
const KEYBOARD_STEP = 10;
const KEYBOARD_LARGE_STEP = 50;

function announce(message: string) {
	const status = h("div", {
		role: "status",
		"aria-live": "polite",
		"aria-atomic": "true",
		style: "position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden",
	});
	status.textContent = message;
	document.body.append(status);
	setTimeout(() => status.remove(), 1000);
}

export default function SplitPane({ defaultSize, minSize, onResize }: SplitPaneProps) {
	const leftPane = h("div", { class: "split-pane-pane" });
	const rightPane = h("div", { class: "split-pane-pane" });
	const divider = h("div", {
		role: "separator",
		"aria-orientation": "vertical",
		"aria-label": "vertical divider 1",
		"aria-valuemin": String(minSize),
		"aria-description":
			"Use left and right arrow keys to resize. Hold Shift for larger steps. Press Home or End to minimize or maximize.",
		tabindex: "0",
		class: "split-pane-divider horizontal",
		"data-divider-index": "0",
	});
	const root = h("div", { class: "split-pane horizontal" }, leftPane, divider, rightPane);

	let sizes: Sizes = [0, 0];
	let width = 0;
	// Content should only be added once the panes have their size, so a graph is fitted into the right space
	const { promise: ready, resolve: markReady } = Promise.withResolvers<void>();

	/** Splits total so the left pane is at least minSize and the right one is not negative */
	const fit = (left: number, total: number): Sizes => {
		const clamped = Math.min(Math.max(left, minSize), total);
		return [clamped, total - clamped];
	};

	const setSizes = (newSizes: Sizes) => {
		sizes = newSizes;
		leftPane.style.width = `${sizes[0]}px`;
		rightPane.style.width = `${sizes[1]}px`;
		divider.setAttribute("aria-valuenow", String(sizes[0]));
	};

	const resizeTo = (newSizes: Sizes) => {
		setSizes(newSizes);
		onResize(newSizes);
	};

	new ResizeObserver(([entry]) => {
		const newWidth = Math.round(entry?.contentRect.width ?? 0);
		if (newWidth <= 0 || newWidth === width) {
			return;
		}
		const available = newWidth - DIVIDER_SIZE;
		const total = sizes[0] + sizes[1];
		if (width === 0 || total === 0) {
			const leftSize =
				typeof defaultSize === "number"
					? defaultSize
					: (parseFloat(defaultSize) / 100) * available;
			setSizes(fit(leftSize, available));
		} else {
			// Keep the proportions when the window is resized
			setSizes(fit((sizes[0] / total) * available, available));
		}
		width = newWidth;
		markReady();
	}).observe(root);

	divider.addEventListener("pointerdown", event => {
		// Only the primary button, as a context menu would swallow the pointerup
		if (event.button !== 0 || divider.classList.contains("dragging")) {
			return;
		}
		event.preventDefault();
		divider.setPointerCapture(event.pointerId);
		divider.classList.add("dragging");

		const { pointerId, clientX: startX } = event;
		const startLeft = sizes[0];
		let frame: number | undefined;
		let lastX = startX;

		const onMove = (e: PointerEvent) => {
			if (e.pointerId !== pointerId) {
				return;
			}
			e.preventDefault();
			lastX = e.clientX;
			frame ??= requestAnimationFrame(() => {
				frame = undefined;
				resizeTo(fit(startLeft + lastX - startX, sizes[0] + sizes[1]));
			});
		};
		const onEnd = (e: PointerEvent) => {
			if (e.pointerId !== pointerId) {
				return;
			}
			if (divider.hasPointerCapture(pointerId)) {
				divider.releasePointerCapture(pointerId);
			}
			if (frame !== undefined) {
				cancelAnimationFrame(frame);
			}
			divider.classList.remove("dragging");
			document.removeEventListener("pointermove", onMove);
			document.removeEventListener("pointerup", onEnd);
			document.removeEventListener("pointercancel", onEnd);
		};
		document.addEventListener("pointermove", onMove);
		document.addEventListener("pointerup", onEnd);
		document.addEventListener("pointercancel", onEnd);
	});

	// Sizes from before the keyboard was first used, restored by Escape
	let sizesBeforeKeyboard: Sizes | undefined;
	divider.addEventListener("keydown", event => {
		if (!["ArrowLeft", "ArrowRight", "Home", "End", "Escape"].includes(event.key)) {
			return;
		}
		event.preventDefault();

		if (event.key === "Escape") {
			if (sizesBeforeKeyboard) {
				// The window may have been resized since
				resizeTo(fit(sizesBeforeKeyboard[0], sizes[0] + sizes[1]));
				sizesBeforeKeyboard = undefined;
				announce("Pane sizes restored");
			}
			return;
		}
		sizesBeforeKeyboard ??= sizes;

		const total = sizes[0] + sizes[1];
		const step = event.shiftKey ? KEYBOARD_LARGE_STEP : KEYBOARD_STEP;
		const newLeft =
			event.key === "Home"
				? minSize
				: event.key === "End"
					? total
					: sizes[0] + (event.key === "ArrowLeft" ? -step : step);
		resizeTo(fit(newLeft, total));

		const pixels = (size: number) =>
			size < 1000
				? `${Math.round(size)} pixels`
				: `${Math.round(size / 10) / 100} thousand pixels`;
		if (event.key === "Home") {
			announce(`Pane 1 minimized to ${pixels(sizes[0])}`);
		} else if (event.key === "End") {
			announce(`Pane 1 maximized to ${pixels(sizes[0])}`);
		} else {
			const pane = event.key === "ArrowRight" ? 0 : 1;
			announce(`Pane ${pane + 1} resized to ${pixels(sizes[pane])}`);
		}
	});

	return { element: root, left: leftPane, right: rightPane, ready };
}
