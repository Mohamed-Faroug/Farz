export function sampleItems<T>(items: readonly T[], count: number): T[] {
  const pool = [...items];
  const length = Math.min(count,pool.length);
  for (let index=0;index<length;index++) {
    const next=index+Math.floor(Math.random()*(pool.length-index));
    [pool[index],pool[next]]=[pool[next],pool[index]];
  }
  return pool.slice(0,length);
}
