export function createMemoryStore() {
  const items = new Map();

  function key(pk, sk) {
    return pk + "\t" + sk;
  }

  return {
    items,
    async get(pk, sk) {
      const value = items.get(key(pk, sk));
      return value ? structuredClone(value) : null;
    },
    async put(item) {
      items.set(key(item.PK, item.SK), structuredClone(item));
      return structuredClone(item);
    },
    async delete(pk, sk) {
      items.delete(key(pk, sk));
    },
    async queryPrefix(pk, skPrefix) {
      const out = [];
      for (const item of items.values()) {
        if (item.PK === pk && String(item.SK).startsWith(skPrefix)) {
          out.push(structuredClone(item));
        }
      }
      return out;
    },
    snapshot() {
      return Array.from(items.values()).map((item) => structuredClone(item));
    }
  };
}
