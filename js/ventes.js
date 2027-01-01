// Les articles que l'on peut acheter en vrai au palais Exclusif. (Le Bûcheron et Le Tronçonneur, eux, ne se vendent pas : niveau ou code cadeau.)
// Pour ouvrir une vente : crée un lien de paiement chez un vrai service de paiement (au nom d'un adulte), puis colle-le entre les guillemets de « lien ».
// Il doit commencer par https:// . Le paiement se passe entièrement sur le site de ce service : le jeu ne voit jamais de carte bancaire.
// Après chaque achat, envoie un code cadeau de ta liste privée à l'acheteur : il le tape sur la borne du palais Exclusif.
// Tant que « lien » est vide, le jeu dit simplement que la vente n'est pas encore ouverte.
export const VENTES = {
  lave: { nom: 'Démon de Lave', prix: '5 €', lien: '' },
  og: { nom: 'Pack OG', prix: '2 €', lien: '' },
  yt: { nom: 'Pack Youtuber', prix: '3 €', lien: '' },
  vip: { nom: 'Pack VIP', prix: '5 €', lien: '' },
  flari: { nom: 'Pack Flari', prix: '3 €', lien: '' },
  scp: { nom: 'Pack SCP', prix: '3 €', lien: '' },
};
export const lienAchat = (id) => (/^https:\/\/[^\s"'<>]+$/.test(VENTES[id]?.lien || '') ? VENTES[id].lien : null);
