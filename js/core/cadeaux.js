// Codes cadeaux de la salle Exclusif. Ici on ne garde que leurs empreintes : les vrais codes sont chez les créateurs du jeu, qui les donnent après un achat.
import { TENUE_OG } from './cosmetiques.js';
const S = globalThis.crypto?.subtle, SEL = 'songe-vr cadeaux 1', TOURS = 200000, L = 20;
const EMPREINTES = {
  lave: '920193f1b522f9275263b27df71ab2419a37b05a170be1f462117d4c8005b20d5ad0e0990a7d8b9912e68a8a65605511a503a7c15840addda45c9bfce42c519a4fcc59d8f3586ad09749c8934d49dc9f720606b62b3a58b1be53bfb209cda0983512c924'
  + 'd269d780336943242a6baae8ca59ab7836e719b3b24782a585d4f2c7a0b35157066e377f04c726396ebfc10ca0a7810b3f37a838b14aa8ae9c9bce8b878b1a04e3871da07a76863cd387f5399b8b93271e58ba2ff09718676cdbc62267610d38a865142d'
  + '6589df392cd459308cbe2cd7b403c0dc32107ff1dd277702ccd262843808f675791e3bed4382c03ce878ec01d54f3db272e20af2910e87c2017a5c82e16a30969537057f4d06e3edadb67a7f8e6bcbb6f4c0c9ff86872589a3b0c9a4b8583cd4630cdf7f'
  + '6f6d87acf7ab4518f7967af3247b0010292b6f3e047853c727cc87662313ba99d2d6577143fdd575eb0732d764c4d16c34144a4f5fea5fe2ecfcd718d53b942d37a69651c0963336fcf1fc3992241dc3091193a5bf5319d9ba98a3d0b23c868f11c99e67'
  + '37b3d2db85d93d0d0dc1775aa798c126f5706ccbd6015f95141d5b25e9a7421293b33d80fba7f407c610491bb00f8904984b03cedd3c465a1e4b074badd9389b9c8d2848a2f26d009afe42fbe8aa32859158f9310467b58d257b4b9265077d709968da0f'
  + '72130d6f27a705459347fdfd2ff51b56ba9c37cdf5220346cfeabe447202950ec259df09d6eaa6ca3bc51a16b0142ee20e204e9e7e640deda8d1dec939dffe24ba83cd33b1746c66d04b65cc09787fdc45add76cf46bd97cf878080b7add3c3014929f12',
  og: '93467d619f33030515ce771e0054b2d05aeb38bee33fc8c58024e544e0727ebcca5d86ffd6dee7511db6d339e26a3fb632f1f431205df60a49a07c1008b06eb2d699414d7d26d9b9e8074e85ef284e65d44984e4271dafac2a28e267a913f705f40e7319'
  + '047acf7c185983c05240e92fcec422427c3bb48a1695c95543ee2d8391a743c6feb547241ab692043c6546c259059e0925a75a651073040cefa911cd3eefc31bcab6d4b322d317e980fa7434288175a982e0a030d865fd5a27f38daa1d14b8c8247e9bbc'
  + 'a88b92bf9e3c234d8e5d0871f2d5f2de2865098def0f8fd7fa3427f3c78a033693241c282f66cb71b455896d577ae713e73217d1ccb274665cd93abbb5aa3e29146550bf4118b72210f9e8ba6629382ec1c3abf99a4bf7cf1e3a781de4ecb045f9cc0346'
  + 'ad80dedfe7213dbe59b18f2c4c9e1b262e22ed4edc3c4baf8b70864d01ccd40a81fe833625c5a7c50b7d89a6e16e74f7c020c34fe366aebddea4b4e9c57813792f4e8ce03642402b9b566632bd1f6dd7106ee60ce066b5c24c872eb8369a905d79d4c71b'
  + '915c9d5f7d291883cdf7aa91ef9426537e4b6610254b6347f9e018773fe642538c66bbd88857e938c9f1b1bbe4e51d3024142a2728c1d2620ce54001673cb06daa693e192bf379e86ffbf5727bfedb04368d2ff7bfde8d0b69e1eaacfbdabae749f988e7'
  + '1a33e9e8044d9dd01999ce369625bc06c4e3d4fa973b434e1b25f21e96334456fdda2009312503e5dfd3d63e9d78def29744c74773966304b9fa58f496c45e4276aae1ca430df4b168673cfc089db62ed1181ee06de024470ce98fff4571dd9ea34284e2',
};
export const net = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
// quel article ce code débloque-t-il ? 'lave', 'og', ou null
export async function cadeau(code) {
  code = net(code); if (!S || code.length !== 12) return null; const t = (x) => new TextEncoder().encode(x);
  const m = await S.importKey('raw', t(code), 'PBKDF2', false, ['deriveBits']), b = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t(SEL), iterations: TOURS }, m, L * 4), h = [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  for (const [id, e] of Object.entries(EMPREINTES)) for (let i = 0; i < e.length; i += L) if (e.startsWith(h, i)) return id;
  return null;
}
// donne l'article au joueur ; faux s'il l'avait déjà
export function donne(game, id) {
  const s = game.save; if (!s.debloque(id)) return false; if (id === 'og') { for (const a of Object.values(TENUE_OG)) if (!s.d.achetes.includes(a)) s.d.achetes.push(a); s.d.sable += 500; s.onSable?.(s.d.sable, 500); } s.write(); game.net.envoieLook(); game.level?.debloque?.(id); return true;
}
