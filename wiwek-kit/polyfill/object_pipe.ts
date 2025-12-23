// declare global {
//   interface Object {
//     pipe<B>(fn1: (a: this) => B): B
//     pipe<B, C>(fn1: (a: this) => B, fn2: (b: B) => C): C
//     pipe<B, C, D>(
//       fn1: (a: this) => B,
//       fn2: (b: B) => C,
//       fn3: (c: C) => D
//     ): D
//     pipe<B, C, D, E>(
//       fn1: (a: this) => B,
//       fn2: (b: B) => C,
//       fn3: (c: C) => D,
//       fn4: (d: D) => E
//     ): E
//     pipe<B, C, D, E, F>(
//       fn1: (a: this) => B,
//       fn2: (b: B) => C,
//       fn3: (c: C) => D,
//       fn4: (d: D) => E,
//       fn5: (e: E) => F
//     ): F
//     pipe<B, C, D, E, F, G>(
//       fn1: (a: this) => B,
//       fn2: (b: B) => C,
//       fn3: (c: C) => D,
//       fn4: (d: D) => E,
//       fn5: (e: E) => F,
//       fn6: (f: F) => G
//     ): G
//     pipe<B, C, D, E, F, G, H>(
//       fn1: (a: this) => B,
//       fn2: (b: B) => C,
//       fn3: (c: C) => D,
//       fn4: (d: D) => E,
//       fn5: (e: E) => F,
//       fn6: (f: F) => G,
//       fn7: (g: G) => H
//     ): H
//     pipe<B, C, D, E, F, G, H, I>(
//       fn1: (a: this) => B,
//       fn2: (b: B) => C,
//       fn3: (c: C) => D,
//       fn4: (d: D) => E,
//       fn5: (e: E) => F,
//       fn6: (f: F) => G,
//       fn7: (g: G) => H,
//       fn8: (h: H) => I
//     ): I
//     pipe<B, C, D, E, F, G, H, I, J>(
//       fn1: (a: this) => B,
//       fn2: (b: B) => C,
//       fn3: (c: C) => D,
//       fn4: (d: D) => E,
//       fn5: (e: E) => F,
//       fn6: (f: F) => G,
//       fn7: (g: G) => H,
//       fn8: (h: H) => I,
//       fn9: (i: I) => J
//     ): J
//     pipe<B, C, D, E, F, G, H, I, J, K>(
//       fn1: (a: this) => B,
//       fn2: (b: B) => C,
//       fn3: (c: C) => D,
//       fn4: (d: D) => E,
//       fn5: (e: E) => F,
//       fn6: (f: F) => G,
//       fn7: (g: G) => H,
//       fn8: (h: H) => I,
//       fn9: (i: I) => J,
//       fn10: (j: J) => K
//     ): K
//   }
// }

// Object.prototype.pipe = function <T>(
//   this: T,
//   ...fns: Array<(x: any) => any>
// ): any {
//   return fns.reduce((acc, fn) => fn(acc), this)
// }

export { }