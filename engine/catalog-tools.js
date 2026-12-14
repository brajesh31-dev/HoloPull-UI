// Catalog validation, filtering and asset path helpers. Existing asset IDs stay unchanged.
export function filterStickers(items, { query = '', tier = 0 } = {}){
  const needle = String(query).trim().toLowerCase();
  const wanted = Number(tier);
  return items.filter(item => (!wanted || item.tier === wanted) &&
    [item.id,item.name,item.line].some(value => String(value).toLowerCase().includes(needle)));
}
export function stickerAssetPath(id){
  if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) throw new TypeError('Invalid sticker id');
  return './stickers/' + id + '.webp';
}

/** Validate the runtime catalog before rendering or enabling navigation. */
export function validateCatalog(items) {
  if (!Array.isArray(items) || items.length === 0) throw new TypeError('Catalog must be a nonempty array');
  const ids = new Set();
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !/^[a-z0-9-]+$/.test(item.id) ||
        typeof item.name !== 'string' || !item.name.trim() || typeof item.line !== 'string' ||
        !Number.isInteger(item.tier) || item.tier < 1 || item.tier > 5 || ids.has(item.id)) {
      throw new TypeError('Invalid or duplicate catalog entry');
    }
    ids.add(item.id);
  }
  return items;
}
