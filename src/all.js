// Node entry: loads engine + all template files + catalog. (The browser bundle inlines the same files.)
'use strict';
const E = require('./engine.js');
require('./templates-einf.js');
require('./templates-akustik.js');
require('./templates-sonne.js');
E.CATALOG = require('./catalog.json');
module.exports = E;
