export const randomUUID = () => globalThis.crypto.randomUUID();
export default {
  randomBytes(count) {
    const bytes = crypto.getRandomValues(new Uint8Array(count));
    return {
      toString: () => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(''),
    };
  },
};
