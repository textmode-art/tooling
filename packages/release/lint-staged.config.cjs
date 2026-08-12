'use strict';

const path = require('node:path');

module.exports = {
	'*': `node ${JSON.stringify(path.join(__dirname, 'src/cli/textmode-release.mjs'))} format-staged`,
};
