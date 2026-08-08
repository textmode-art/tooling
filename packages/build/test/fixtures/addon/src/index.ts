import { peerValue } from 'textmode.js';

export const version = __TEXTMODE_VERSION__;
export const minified = IS_MINIFIED;
export const pluginValue = '__PLUGIN_VALUE__';
export const usedValue = `used:${peerValue}`;

export function unusedValue(): string {
	return 'UNUSED_EXPORT_MARKER';
}

export const api = {
	_internalMethod(): string {
		return 'internal';
	},
	['_quotedMethod'](): string {
		return 'quoted';
	},
};

function createPureValue(): Readonly<{ value: string }> {
	return Object.freeze({ value: 'pure' });
}

export const pureValue = /* @__PURE__ */ createPureValue();
