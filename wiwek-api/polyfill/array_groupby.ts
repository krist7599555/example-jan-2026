declare global {
  interface Array<T> {
    groupBy<K extends keyof T>(
      keyFn: ((item: T) => K) | K
    ): Record<K, T[]>
  }
}

Array.prototype.groupBy = function<T, K extends keyof T>(
  keyFn: ((item: T) => K) | K
): Record<K, T[]> {
  const result = {} as Record<K, T[]>

  for (const item of this) {
    const key = typeof keyFn === 'function' 
      ? keyFn(item) 
      : (typeof keyFn === 'string' ? item[keyFn as unknown as keyof T] : keyFn) as K
    
    result[key] ??= []
    result[key].push(item)
  }

  return result
}

export {}