export const saveKey = 'jwt-appraiser.v3';

export function readProgress(storage) {
  const current = storage.getItem(saveKey);
  if (current !== null) return JSON.parse(current);

  // Older releases used a site prefix. Only read a unique save for this game.
  const keys = Object.keys(storage);
  for (const version of [3, 2, 1]) {
    const matches = keys.filter(key => key.endsWith('.jwt-inspector.v' + version));
    if (matches.length > 1) return null;
    if (matches.length === 1) return JSON.parse(storage.getItem(matches[0]));
  }
  return null;
}
