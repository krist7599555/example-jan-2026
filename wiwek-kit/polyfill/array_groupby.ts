declare global {
  interface Array<T> {
    groupBy<FN extends keyof T | ((item: T) => any)>(
      keyFn: FN
    ): Record<FN extends keyof T ? T[FN] & string : FN extends (item: T) => infer R ? R : string, T[]>
  }
}

Array.prototype.groupBy = function <T>(
  keyFn: ((item: T) => any) | keyof T
): Record<string & string, T[]> {
  const result = {} as Record<string, T[]>

  for (const item of this) {
    const key = typeof keyFn === 'function'
      ? keyFn(item)
      : (typeof keyFn === 'string' ? item[keyFn as unknown as keyof T] : keyFn)

    // @ts-ignore
    result[key] ??= []
    // @ts-ignore
    result[key].push(item)
  }

  return result
}

export { }