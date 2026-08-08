// @ts-check

import { configureMemberPages, ROUTER_NAME } from './constants.js';
import { AllMemberPagesRouter } from './router.js';

/**
 * TypeDoc plugin load function.
 *
 * @param {import('typedoc').Application} app
 * @param {{ memberPageKinds?: string[] }} [options]
 * @returns {void}
 */
export function load(app, options = {}) {
	configureMemberPages(options.memberPageKinds ?? ['method', 'property', 'accessor']);

	app.renderer.defineRouter(ROUTER_NAME, AllMemberPagesRouter);
	app.logger.verbose('[typedoc] Registered all member pages router');
}
