const u64 = (value: bigint) => BigInt.asUintN(64, value);

/** SplitMix64, the same generator as the Swift version. */
function next(state: bigint): [value: bigint, state: bigint] {
  const advanced = u64(state + 0x9e3779b97f4a7c15n);
  let z = advanced;
  z = u64((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n);
  z = u64((z ^ (z >> 27n)) * 0x94d049bb133111ebn);
  return [z ^ (z >> 31n), advanced];
}

/** Shuffles like Swift's `shuffled(using:)`, so a seed deals the same game in both versions. */
export function shuffle<T>(items: readonly T[], random: string): [items: T[], random: string] {
  const result = [...items];
  let state = BigInt(random);
  for (let i = 0; i < result.length - 1; i++) {
    const bound = BigInt(result.length - i);
    const threshold = u64(-bound) % bound;
    let product: bigint;
    do {
      let value: bigint;
      [value, state] = next(state);
      product = value * bound;
    } while (u64(product) < threshold);
    const j = i + Number(product >> 64n);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return [result, state.toString()];
}
