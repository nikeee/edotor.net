import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { getShareUrl, getSourceFromUrl } from "./utils.js";

// Node < 26 does not expose the ES2025 Uint8Array base64 helpers yet.
if (typeof Uint8Array.prototype.toBase64 !== "function") {
	Uint8Array.prototype.toBase64 = function () {
		return Buffer.from(this).toString("base64url");
	};
}
if (typeof Uint8Array.fromBase64 !== "function") {
	Uint8Array.fromBase64 = ((value: string) =>
		new Uint8Array(Buffer.from(value, "base64url"))) as typeof Uint8Array.fromBase64;
}

describe("getShareUrl", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("replaces the engine query parameter instead of appending another one", () => {
		vi.stubGlobal("document", {
			location: { href: "https://edotor.net/?engine=neato" },
		});

		const shared = getShareUrl({ source: "digraph { a -> b }", engine: "neato" });
		const url = new URL(shared);

		expect(url.searchParams.getAll("engine")).toEqual(["neato"]);
		expect(getSourceFromUrl(url)).toEqual({
			source: "digraph { a -> b }",
			engine: "neato",
		});
	});
});
