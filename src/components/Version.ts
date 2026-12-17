import { h } from "../dom.js";

const version = import.meta.env.VITE_VERSION;

export default () => h("span", { title: `Version ${version}` }, `v${version}`);
