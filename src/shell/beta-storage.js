// La bêta est servie sous /beta/, sur le même domaine que la version principale :
// sans préfixe, les deux partageraient les mêmes données localStorage.
// Ce module doit être importé avant tout accès au stockage.
export const IS_BETA = /\/beta(\/|$)/.test(window.location.pathname);

if (IS_BETA) {
  const proto = window.Storage.prototype;
  ['getItem', 'setItem', 'removeItem'].forEach((method) => {
    const original = proto[method];
    proto[method] = function (key, ...rest) {
      return original.call(this, 'beta:' + key, ...rest);
    };
  });
}
