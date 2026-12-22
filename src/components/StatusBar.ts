import { h } from "../dom.js";

import Version from "./Version.js";

export type StatusBarProps = {
	onClickProblems: () => void;
};

/** Stays empty until the editor is loaded and reports its state. */
export default function StatusBar({ onClickProblems }: StatusBarProps) {
	const problems = h("button", {
		type: "button",
		class: "status-problems",
		title: "Go to next problem",
		onclick: onClickProblems,
	});
	problems.hidden = true;
	const position = h("span");

	return {
		element: h(
			"footer",
			{ class: "status-bar" },
			problems,
			h("span", { class: "status-end" }, position),
			...(import.meta.env.DEV ? [Version()] : []),
		),
		setProblems: (count: number) => {
			problems.hidden = false;
			problems.disabled = count === 0;
			problems.textContent =
				count === 0 ? "No problems" : count === 1 ? "1 problem" : `${count} problems`;
		},
		setPosition: (line: number, column: number) => {
			position.textContent = `Ln ${line}, Col ${column}`;
		},
	};
}
