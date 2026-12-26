/**
 * Name of the sound file of a text: public/voices/<voice>/<name>.m4a. The recording tool uses the same function,
 * so a changed sentence gets another name and never plays an old recording.
 */
export const getRecordingName = (text: string): string => {
  const plain = text.replace(/’/g, "'").replace(/\s+/g, ' ').trim();
  // A 53-bit hash (cyrb53): short, and the same in the browser and in Node
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (const character of plain) {
    const code = character.codePointAt(0) ?? 0;
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
};
