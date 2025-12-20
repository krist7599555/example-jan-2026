declare global {
  function pipe<A>(a: A): A
  function pipe<A, B>(a: A, fn1: (a: A) => B): B
  function pipe<A, B, C>(a: A, fn1: (a: A) => B, fn2: (b: B) => C): C
  function pipe<A, B, C, D>(
    a: A,
    fn1: (a: A) => B,
    fn2: (b: B) => C,
    fn3: (c: C) => D
  ): D
  function pipe<A, B, C, D, E>(
    a: A,
    fn1: (a: A) => B,
    fn2: (b: B) => C,
    fn3: (c: C) => D,
    fn4: (d: D) => E
  ): E
  function pipe<A, B, C, D, E, F>(
    a: A,
    fn1: (a: A) => B,
    fn2: (b: B) => C,
    fn3: (c: C) => D,
    fn4: (d: D) => E,
    fn5: (e: E) => F
  ): F
  function pipe<A, B, C, D, E, F, G>(
    a: A,
    fn1: (a: A) => B,
    fn2: (b: B) => C,
    fn3: (c: C) => D,
    fn4: (d: D) => E,
    fn5: (e: E) => F,
    fn6: (f: F) => G
  ): G
  function pipe<A, B, C, D, E, F, G, H>(
    a: A,
    fn1: (a: A) => B,
    fn2: (b: B) => C,
    fn3: (c: C) => D,
    fn4: (d: D) => E,
    fn5: (e: E) => F,
    fn6: (f: F) => G,
    fn7: (g: G) => H
  ): H
  function pipe<A, B, C, D, E, F, G, H, I>(
    a: A,
    fn1: (a: A) => B,
    fn2: (b: B) => C,
    fn3: (c: C) => D,
    fn4: (d: D) => E,
    fn5: (e: E) => F,
    fn6: (f: F) => G,
    fn7: (g: G) => H,
    fn8: (h: H) => I
  ): I
  function pipe<A, B, C, D, E, F, G, H, I, J>(
    a: A,
    fn1: (a: A) => B,
    fn2: (b: B) => C,
    fn3: (c: C) => D,
    fn4: (d: D) => E,
    fn5: (e: E) => F,
    fn6: (f: F) => G,
    fn7: (g: G) => H,
    fn8: (h: H) => I,
    fn9: (i: I) => J
  ): J
  function pipe<A, B, C, D, E, F, G, H, I, J, K>(
    a: A,
    fn1: (a: A) => B,
    fn2: (b: B) => C,
    fn3: (c: C) => D,
    fn4: (d: D) => E,
    fn5: (e: E) => F,
    fn6: (f: F) => G,
    fn7: (g: G) => H,
    fn8: (h: H) => I,
    fn9: (i: I) => J,
    fn10: (j: J) => K
  ): K
}

function pipe<T>(value: T, ...fns: Array<(x: any) => any>): any {
  return fns.reduce((acc, fn) => fn(acc), value)
}

globalThis.pipe = pipe

export { pipe }
