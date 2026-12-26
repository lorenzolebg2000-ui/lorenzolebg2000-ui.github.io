// Les pseudos des créateurs du jeu sont réservés. Le code secret (que seuls les créateurs connaissent) ouvre une clé rangée ici sous scellé ;
// cette clé signe « c'est bien moi », et le jeu des autres joueurs vérifie la signature avant de montrer le tag « Owner ». Taper le pseudo ne suffit donc pas.
const CLE = { kty: 'EC', crv: 'P-256', x: '7Ki5JX9mDay2NEvGPgzybW6K4seDsAPmX02YhJYq6G8', y: 'ytJET4NBF9xzgSQuJyCxHChb6qBKFLwcgaPRcB9IKG0' };
const COFFRE = { sel: 'QR74cOTr5qwLIwF0pPGOjA==', iv: 'R19aF5cfnpqQGV/T', c: 'IdH3lN9Q/HbKNshkANhhK87Ta3mURBeaKjpcIZr79ohswBb1Qch+8hRusuqMSG1J5IDomTN8qVApOTei6+egnEifFcgQrNr5fbza1xz7eQK2+9G+latyKjVlmXknV0XIyUh13m+34BtQXhOcrEXRWI/XFmx5djpSSLLWvmHdatTx+QTRyELDnQEFg7mzJW94Uj0z7LdfFVJGAw==' }, TOURS = 400000;
export const CREATEURS = ['Songevrdev', 'Songedevoffi'];
const S = globalThis.crypto?.subtle, txt = (t) => new TextEncoder().encode(t), oct = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)), b64 = (a) => btoa(String.fromCharCode(...new Uint8Array(a)));
// « S0ngeVRdev », « SongeVrDev_ » ou des lettres d'un autre alphabet : c'est le même pseudo
const SOSIES = { 0: 'o', 1: 'i', l: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 'а': 'a', 'е': 'e', 'ё': 'e', 'о': 'o', 'с': 'c', 'ѕ': 's', 'і': 'i', 'ԁ': 'd', 'п': 'n', 'ո': 'n', 'ν': 'v', 'ѵ': 'v', 'г': 'r', 'ο': 'o', 'ε': 'e', 'ɡ': 'g', 'ƒ': 'f' };
const plat = (t) => [...String(t).normalize('NFKD').toLowerCase()].map((c) => SOSIES[c] ?? c).join('').replace(/[^a-z]/g, '');
// le pseudo de créateur auquel ce nom ressemble, sinon null
export function reserve(nom) { const p = plat(nom); return CREATEURS.find((c) => p.includes(plat(c))) || null; }
const phrase = (nom, pid, t) => txt(`songe-vr|${nom}|${pid}|${t}`);
let pub = null;
// la signature d'un autre joueur est-elle vraie ? Elle ne vaut que pour ce pseudo, cette connexion et cette soirée
export async function authentique(nom, pid, sceau) {
  if (!S || !CREATEURS.includes(nom) || !pid || !Array.isArray(sceau) || !Number.isFinite(sceau[0]) || typeof sceau[1] !== 'string' || sceau[1].length > 120 || Math.abs(Date.now() - sceau[0]) > 36 * 3600e3) return false;
  try { pub ??= await S.importKey('jwk', CLE, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, oct(sceau[1]), phrase(nom, pid, sceau[0])); } catch { return false; }
}
// La clé ouverte reste dans ce navigateur ; aucun script ne peut la relire, seulement s'en servir.
const base = (mode, f) => new Promise((ok, non) => { const q = indexedDB.open('songe-vr', 1); q.onupgradeneeded = () => q.result.createObjectStore('cles'); q.onerror = () => non(q.error); q.onsuccess = () => { const t = q.result.transaction('cles', mode), r = f(t.objectStore('cles')); t.oncomplete = () => { q.result.close(); ok(r?.result); }; t.onerror = () => non(t.error); }; });
export class Createur {
  constructor(game) { this.game = game; this.cle = null; this.pret = this.charge(); }
  async charge() { try { this.cle = await base('readonly', (s) => s.get('createur')) || null; } catch { /* navigation privée */ } }
  // on est « Owner » quand on a la clé et qu'on porte un des deux pseudos
  get actif() { return !!this.cle && CREATEURS.includes(this.game.save.d.nom); }
  get possible() { return !!S; }
  async ouvre(code) {
    code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!S || code.length !== 12) return false;
    try { const m = await S.importKey('raw', txt(code), 'PBKDF2', false, ['deriveKey']), k = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: oct(COFFRE.sel), iterations: TOURS }, m, { name: 'AES-GCM', length: 256 }, false, ['decrypt']), p = await S.decrypt({ name: 'AES-GCM', iv: oct(COFFRE.iv) }, k, oct(COFFRE.c)); this.cle = await S.importKey('pkcs8', p, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); } catch { return false; }
    try { await base('readwrite', (s) => s.put(this.cle, 'createur')); } catch { /* la clé marchera au moins jusqu'à ce soir */ } return true;
  }
  async signe(pid) { if (!this.actif || !pid) return null; try { const t = Date.now(); return [t, b64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, this.cle, phrase(this.game.save.d.nom, pid, t)))]; } catch { return null; } }
}
