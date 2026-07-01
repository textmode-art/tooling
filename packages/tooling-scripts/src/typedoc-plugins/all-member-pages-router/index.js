// @ts-check

import { Converter, ParameterType } from 'typedoc';

import { configureMemberPages, ROUTER_NAME } from './constants.js';
import { AllMemberPagesRouter } from './router.js';

/**
 * TypeDoc plugin load function.
 *
 * @param {import('typedoc').Application} app
 * @returns {void}
 */
export function load(app) {
	app.options.addDeclaration({
		name: 'textmodeMemberPageKinds',
		help: 'Direct member kinds that may be split into focused API pages.',
		type: ParameterType.Array,
		defaultValue: ['method', 'property', 'accessor'],
	});

	app.converter.on(Converter.EVENT_BEGIN, () => {
		configureMemberPages(app.options.getValue('textmodeMemberPageKinds'));
	});

	app.renderer.defineRouter(ROUTER_NAME, AllMemberPagesRouter);
	app.logger.verbose('[typedoc] Registered all member pages router');
}
