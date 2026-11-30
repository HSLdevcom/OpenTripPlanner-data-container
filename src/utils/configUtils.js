// This file exists to avoid a circular dependency between config.js and utils/builderUtils.js.

/**
 * Applies id -> patch overrides from the EXTRA_SRC env var format to an array
 * of entries (gtfs or netex), returning a new array (does not mutate the
 * input). For each id in `extraSrc`:
 * - if a matching entry exists and the patch has `remove: true`, that entry
 *   is dropped;
 * - else if a matching entry exists, the patch is shallow-merged onto it;
 * - else the patch is appended as a brand-new entry (with `id` set).
 *
 * @param {Object[]} entries - existing entries (each with an `id`).
 * @param {Object.<string,Object>} extraSrc - id-keyed patch/remove/add instructions.
 * @returns {Object[]} a new array with overrides applied.
 */
const applyExtraSrc = (entries, extraSrc) => {
  const overriddenIds = [];
  const result = entries.reduce((acc, src) => {
    const patch = extraSrc[src.id];
    if (patch) {
      overriddenIds.push(src.id);
      if (patch.remove) {
        return acc;
      }
      acc.push({ ...src, ...patch });
    } else {
      acc.push(src);
    }
    return acc;
  }, []);
  Object.keys(extraSrc).forEach(id => {
    if (!overriddenIds.includes(id)) {
      result.push({ ...extraSrc[id], id });
    }
  });
  return result;
};

const EXTRA_SRC_TYPES = ['gtfs', 'netex'];

/**
 * Returns the problems in the EXTRA_SRC instructions: every entry must have a
 * `type` that is one of EXTRA_SRC_TYPES.
 *
 * @param {Object.<string,Object>} extraSrc
 * @returns {string[]} error messages, empty when valid.
 */
const validateExtraSrcTypes = extraSrc =>
  Object.keys(extraSrc)
    .filter(id => !EXTRA_SRC_TYPES.includes(extraSrc[id].type))
    .map(
      id =>
        `EXTRA_SRC "${id}" needs "type" to be one of ${EXTRA_SRC_TYPES.join(', ')}`,
    );

/**
 * Selects the EXTRA_SRC instructions of one source type, with the `type` key
 * stripped so that the result can be given to applyExtraSrc.
 *
 * @param {string} type - one of EXTRA_SRC_TYPES.
 * @param {Object.<string,Object>} extraSrc
 * @returns {Object.<string,Object>} id-keyed patch/remove/add instructions.
 */
const selectExtraSrc = (type, extraSrc) => {
  const selected = {};
  Object.keys(extraSrc).forEach(id => {
    const { type: entryType, ...patch } = extraSrc[id];
    if (entryType === type) {
      selected[id] = patch;
    }
  });
  return selected;
};

/**
 * Builds an id -> entry lookup map from an array of entries that each have
 * an `id` field.
 *
 * @param {Object[]} entries
 * @returns {Object.<string,Object>}
 */
const buildIdMap = entries => {
  const map = {};
  entries.forEach(entry => {
    map[entry.id] = entry;
  });
  return map;
};

module.exports = {
  applyExtraSrc,
  buildIdMap,
  selectExtraSrc,
  validateExtraSrcTypes,
};
