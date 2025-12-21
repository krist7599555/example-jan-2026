declare global {
  interface Array<T> {
    groupBy<K extends keyof T>(
      keyFn: ((item: T) => K) | K
    ): Record<K, T[]>
  }
}

Array.prototype.groupBy = function <T, K extends keyof T>(
  keyFn: ((item: T) => T[K]) | K
): Record<T[K] & string, T[]> {
  const result = {} as Record<T[K] & string, T[]>

  for (const item of this) {
    const key = typeof keyFn === 'function'
      ? keyFn(item)
      : (typeof keyFn === 'string' ? item[keyFn as unknown as keyof T] : keyFn) as K

    // @ts-ignore
    result[key] ??= []
    // @ts-ignore
    result[key].push(item)
  }

  return result
}

export { }