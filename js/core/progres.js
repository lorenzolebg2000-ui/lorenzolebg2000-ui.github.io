// Niveaux du joueur : chaque grain de sable gagné donne aussi un point d'expérience, et chaque niveau demande un peu plus que le précédent.
export const RANG_MAX = 999;
export const seuil = (n) => 100 * (n - 1) + 15 * (n - 1) * (n - 2); // points qu'il faut avoir pour être au niveau n
export const rang = (xp) => Math.min(RANG_MAX, 1 + Math.floor((-85 + Math.sqrt(7225 + 60 * Math.max(0, xp))) / 30 + 1e-9));
export const part = (xp) => { const n = rang(xp), a = seuil(n); return Math.min(1, Math.max(0, (xp - a) / (seuil(n + 1) - a))); }; // chemin fait vers le niveau suivant, de 0 à 1
