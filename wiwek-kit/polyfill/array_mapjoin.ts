declare global {
  interface Array<T> {
    mapJoin(sep: string, fn: (item: T) => string): string
  }
}

Array.prototype.mapJoin = function <T>(this: Array<T>, sep: string, fn: (f: T) => string): string {
  return this.map(fn).join(sep)
}

export { }