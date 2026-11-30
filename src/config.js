const assert = require('assert');
const path = require('path');
const {
  applyExtraSrc,
  buildIdMap,
  selectExtraSrc,
  validateExtraSrcTypes,
} = require('./utils/configUtils.js');
const {
  validateConfigSources,
} = require('./utils/configSourceValidationUtils.js');

// OBA filter erases files which it does not recognize from GTFS packages
// this array specifies the file names which should be preserved
const passOBAfilter = ['emissions.txt', 'translations.txt'];

assert(process.env.ROUTER_NAME !== undefined, 'ROUTER_NAME must be defined');

// Absolute, __dirname-based paths so these resolve correctly regardless of the
// process's current working directory.
const configsDir = path.resolve(__dirname, '../configs');
const logbackConfigPath = path.resolve(
  __dirname,
  'logback-include-extensions.xml',
);

// Require router config from router directory
const router = require(
  path.join(configsDir, process.env.ROUTER_NAME, 'config'),
);

// EXTRA_SRC format should be {"FOLI": {"type": "gtfs", "url": "https://data.foli.fi/gtfs/gtfs.zip",  "fit": false, "rules": ["waltti/gtfs-rules/waltti.rule"]}}
// but you can only define, for example, new url and the other key value pairs will remain the same as they are defined in this file.
// Every entry needs "type" ("gtfs" or "netex"): it selects the router config list (gtfs or netex) that the entry is applied to.
// It is also possible to add a completely new entry by defining object with unused id or to remove one by defining "remove": true
const extraSrc =
  process.env.EXTRA_SRC !== undefined ? JSON.parse(process.env.EXTRA_SRC) : {};
const extraSrcTypeErrors = validateExtraSrcTypes(extraSrc);
assert(
  extraSrcTypeErrors.length === 0,
  `Invalid EXTRA_SRC:\n${extraSrcTypeErrors.join('\n')}`,
);
// override, remove, or add gtfs entries defined in extraSrc
router.gtfs = applyExtraSrc(router.gtfs, selectExtraSrc('gtfs', extraSrc));
// the netex list is created only when the router config has one or extraSrc adds an entry
const netexExtraSrc = selectExtraSrc('netex', extraSrc);
if (router.netex || Object.keys(netexExtraSrc).length > 0) {
  router.netex = applyExtraSrc(router.netex || [], netexExtraSrc);
}

// Validate the config after EXTRA_SRC overrides so runtime overrides are caught too.
const configSourceErrors = validateConfigSources(
  process.env.ROUTER_NAME,
  router,
);
assert(
  configSourceErrors.length === 0,
  `Invalid configs/${process.env.ROUTER_NAME}/config.js:\n${configSourceErrors.join('\n')}`,
);

const SPLIT_BUILD_TYPE = process.env.SPLIT_BUILD_TYPE || 'NO_SPLIT_BUILD';

const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const extraOSM =
  process.env.EXTRA_OSM !== undefined ? JSON.parse(process.env.EXTRA_OSM) : {};

const osm = {
  estonia: 'https://download.geofabrik.de/europe/estonia-latest.osm.pbf',
  finland:
    'https://karttapalvelu.storage.hsldev.com/finland.osm/finland.osm.pbf',
  hsl: 'https://karttapalvelu.storage.hsldev.com/hsl.osm/hsl.osm.pbf',
  kajaani:
    'https://karttapalvelu.storage.hsldev.com/waltti.osm/kajaani.osm.pbf',
  oulu: 'https://karttapalvelu.storage.hsldev.com/waltti.osm/oulu.osm.pbf',
  rovaniemi:
    'https://karttapalvelu.storage.hsldev.com/waltti.osm/rovaniemi.osm.pbf',
  southFinland:
    'https://karttapalvelu.storage.hsldev.com/waltti.osm/south_finland.osm.pbf',
  vaasa: 'https://karttapalvelu.storage.hsldev.com/waltti.osm/vaasa.osm.pbf',
  varely: 'https://karttapalvelu.storage.hsldev.com/finland.osm/varely.osm.pbf',
  ...extraOSM,
};

const dem = {
  waltti:
    'https://elevdata.blob.core.windows.net/elevation/waltti/waltti-10m-elevation-model_20190927.tif',
  hsl: 'https://elevdata.blob.core.windows.net/elevation/hsl/hsl-10m-elevation-model_20190920.tif',
};

const constants = {
  BUFFER_SIZE: 1024 * 1024 * 32,
};

module.exports = {
  router,
  gtfsMap: buildIdMap(router.gtfs),
  osm: router.osm.map(id => {
    return { id, url: osm[id] };
  }), // array of id, url (OSM data) pairs
  dem: router.dem ? [{ id: router.dem, url: dem[router.dem] }] : null, // currently only one DEM file is used
  dataToolImage: `hsldevcom/otp-data-tools:${process.env.TOOLS_TAG || 'v3'}`,
  dataDir: `${process.cwd()}/data`,
  storageDir: `${process.cwd()}/storage`,
  configsDir,
  logbackConfigPath,
  constants,
  passOBAfilter,
  SPLIT_BUILD_TYPE,
  timezone,
};
