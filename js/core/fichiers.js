// Aller chercher un fichier du jeu. Un petit raté du réseau ne doit pas empêcher un rêve de s'ouvrir : on essaie trois fois avant d'abandonner.
// En ligne, la page donne l'empreinte de chaque fichier : l'adresse change en même temps que le fichier, et le navigateur ne mélange jamais une vieille version avec une neuve.
// les téléphones et les casques gardent des réglages légers, pour rester fluides
export const LEGER = /Quest|OculusBrowser|Pico|Wolvic|Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches;
const E = globalThis.FICHIERS || {};
export const adresse = (chemin) => (E[chemin] ? `${chemin}?v=${E[chemin]}` : chemin);
export async function essais(f) { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i > 1) throw e; await new Promise((r) => setTimeout(r, 350 + 1200 * i)); } }
const cherche = (chemin, lit) => essais(() => fetch(adresse(chemin)).then((r) => { if (!r.ok) throw new Error(`${chemin} : ${r.status}`); return r[lit](); }));
export const json = (chemin) => cherche(chemin, 'json');
export const octets = (chemin) => cherche(chemin, 'arrayBuffer');
// garde en mémoire ce qui est chargé, mais jamais un échec
export const garde = (cache, nom, f) => (cache[nom] ??= essais(f).catch((e) => { delete cache[nom]; throw e; }));
