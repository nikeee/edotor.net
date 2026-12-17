type Attributes = Record<string, string | ((event: Event) => void)>;

/**
 * Creates an element. Attributes starting with "on" become event listeners.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	attributes: Attributes = {},
	...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
	const element = document.createElement(tag);
	for (const [name, value] of Object.entries(attributes)) {
		if (typeof value === "function") {
			element.addEventListener(name.slice(2), value);
		} else {
			element.setAttribute(name, value);
		}
	}
	element.append(...children);
	return element;
}
