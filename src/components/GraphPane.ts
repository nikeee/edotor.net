import Graph, { type GraphProps } from "./Graph.js";

export interface GraphPaneProps extends GraphProps {
	hasErrors: boolean;
}

export default function GraphPane(container: HTMLElement) {
	const graph = new Graph();

	const div = document.createElement("div");
	div.style.width = "100%";
	div.style.height = "100%";
	div.append(graph.element);
	container.append(div);

	return (props: GraphPaneProps) => {
		div.style.opacity = props.hasErrors ? "0.5" : "1";
		graph.update(props);
	};
}
