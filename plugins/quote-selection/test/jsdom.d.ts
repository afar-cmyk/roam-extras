// jsdom ships no types in this repository's dependencies; these tests use only its DOM and its constructor.
declare module "jsdom" {
	export class JSDOM {
		constructor(html?: string);
		readonly window: Window & typeof globalThis;
	}
}
