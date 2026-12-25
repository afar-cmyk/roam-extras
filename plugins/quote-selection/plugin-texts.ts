// The plugin's own title and description in the other languages Pi Roam's page speaks (its manifest's English is the
// fallback): the Plugins page and plugin lists show these to readers of those languages. Contributed to `PluginTexts`
// from `web.tsx`, as Pi's own translations plugin does for the built-in plugins.

import type { PluginTextsEntry } from "@earendil-works/pi-roam/v1/web";
import { quoteSelectionPlugin } from "./plugin.ts";

const NAME = quoteSelectionPlugin.name;

/** The plugin's title and description, by language, without English (the manifest's words). */
export const pluginTexts: readonly PluginTextsEntry[] = [
	{
		locale: "es",
		plugins: {
			[NAME]: {
				title: "Citar selección",
				description:
					"Roam Extras: cita solo la parte de una respuesta que seleccionas, como la cita nativa, y vuelve a ella desde la cita en el chat.",
			},
		},
	},
	{
		locale: "de",
		plugins: {
			[NAME]: {
				title: "Auswahl zitieren",
				description:
					"Roam Extras: zitiert nur den ausgewählten Teil einer Antwort, wie das native Zitieren, und springt vom Zitat im Chat zu ihm zurück.",
			},
		},
	},
	{
		locale: "fr",
		plugins: {
			[NAME]: {
				title: "Citer la sélection",
				description:
					"Roam Extras : cite uniquement la partie d’une réponse que vous sélectionnez, comme la citation native, et y revient depuis la citation dans le chat.",
			},
		},
	},
	{
		locale: "ja",
		plugins: {
			[NAME]: {
				title: "選択範囲を引用",
				description:
					"Roam Extras：回答の中で選択した部分だけをネイティブの引用と同じように引用し、チャットの引用からその箇所へ戻れます。",
			},
		},
	},
	{
		locale: "ko",
		plugins: {
			[NAME]: {
				title: "선택 항목 인용",
				description:
					"Roam Extras: 답변에서 선택한 부분만 기본 인용처럼 인용하고, 채팅의 인용에서 그 위치로 돌아갑니다.",
			},
		},
	},
	{
		locale: "zh-Hans",
		plugins: {
			[NAME]: {
				title: "引用所选内容",
				description: "Roam Extras：仅引用回复中你选中的部分，与原生引用一致，并可从聊天中的引用跳回该位置。",
			},
		},
	},
	{
		locale: "zh-Hant",
		plugins: {
			[NAME]: {
				title: "引用所選內容",
				description: "Roam Extras：僅引用回覆中你選取的片段，與原生引用一致，並可從聊天中的引用跳回該位置。",
			},
		},
	},
];
