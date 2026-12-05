'use strict';

const path = require('node:path');

module.exports = {
	'*': `node ${JSON.stringify(path.join(__dirname, 'dist/cli/textmode-release.js'))} format-staged`,
};
