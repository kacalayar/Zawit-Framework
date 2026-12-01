/**
 * Compose an array of async middlewares into a single onion-model pipeline.
 * @param {Array<(ctx: any, next: () => Promise<void>) => Promise<any> | any>} middlewares
 * @returns {(ctx: any, finalHandler?: () => Promise<any>) => Promise<any>}
 */
export function compose(middlewares) {
  return function run(ctx, finalHandler) {
    let index = -1;

    function dispatch(i) {
      if (i <= index) {
        return Promise.reject(new Error('next() called multiple times'));
      }
      index = i;

      const fn = i < middlewares.length ? middlewares[i] : finalHandler;
      if (!fn) return Promise.resolve();

      try {
        return Promise.resolve(fn(ctx, () => dispatch(i + 1)));
      } catch (err) {
        return Promise.reject(err);
      }
    }

    return dispatch(0);
  };
}
