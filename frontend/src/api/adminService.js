import apiClient from './axiosClient'

/**
 * RF-20 : liste de tous les utilisateurs inscrits (filtrable par rôle/statut).
 */
export async function listerUtilisateurs({ role, statut } = {}) {
  const { data } = await apiClient.get('/admin/users/', {
    params: { role, statut },
  })
  return data
}

/**
 * RF-21 : modifier un compte utilisateur (ex. valider, changer un champ).
 */
export async function modifierUtilisateur(id, donnees) {
  const { data } = await apiClient.patch(`/admin/users/${id}/`, donnees)
  return data
}

/**
 * RF-21 : suspendre un compte utilisateur.
 */
export async function suspendreUtilisateur(id) {
  const { data } = await apiClient.patch(`/admin/users/${id}/`, { statut: 'suspendu' })
  return data
}

/**
 * RF-03 : valider un compte en attente.
 */
export async function validerUtilisateur(id) {
  const { data } = await apiClient.patch(`/admin/users/${id}/`, { statut: 'valide' })
  return data
}

/**
 * RF-03 : refuser un compte en attente.
 */
export async function refuserUtilisateur(id) {
  const { data } = await apiClient.patch(`/admin/users/${id}/`, { statut: 'refuse' })
  return data
}

/**
 * RF-21 : supprimer un compte utilisateur.
 */
export async function supprimerUtilisateur(id) {
  await apiClient.delete(`/admin/users/${id}/`)
}

/**
 * RF-23 : statistiques globales d'utilisation de la plateforme.
 */
export async function obtenirStatistiques() {
  const { data } = await apiClient.get('/admin/stats/')
  return data
}

/**
 * RF-22 : liste des annonces du marché, pour la modération.
 */
export async function listerAnnoncesModeration({ moderation, q } = {}) {
  const { data } = await apiClient.get('/admin/annonces/', {
    params: { moderation: moderation || undefined, q: q || undefined },
  })
  return Array.isArray(data) ? data : data?.results ?? []
}

/**
 * RF-22 : masquer une annonce (elle disparaît du marché, restaurable).
 */
export async function masquerAnnonce(id) {
  const { data } = await apiClient.post(`/admin/annonces/${id}/masquer/`)
  return data
}

/**
 * RF-22 : restaurer une annonce masquée.
 */
export async function restaurerAnnonce(id) {
  const { data } = await apiClient.post(`/admin/annonces/${id}/restaurer/`)
  return data
}

/**
 * RF-22 : supprimer définitivement une annonce.
 */
export async function supprimerAnnonceAdmin(id) {
  await apiClient.delete(`/admin/annonces/${id}/`)
}
