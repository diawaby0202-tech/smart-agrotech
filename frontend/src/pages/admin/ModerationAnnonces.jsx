import { useCallback, useEffect, useState } from 'react'
import {
  listerAnnoncesModeration,
  masquerAnnonce,
  restaurerAnnonce,
  supprimerAnnonceAdmin,
} from '../../api/adminService'
import { messageErreur } from '../../api/modulesService'
import Message from '../../components/common/Message'
import Spinner from '../../components/common/Spinner'

const LIBELLES_CATEGORIE = {
  cereales: 'Céréales',
  legumes: 'Légumes',
  fruits: 'Fruits',
  betail: 'Bétail',
  intrants: 'Intrants / matériel',
  autre: 'Autre',
}
const formatPrix = new Intl.NumberFormat('fr-FR')

/**
 * RF-22 : modération des annonces du marché par l'administrateur.
 */
export default function ModerationAnnonces() {
  const [annonces, setAnnonces] = useState([])
  const [filtres, setFiltres] = useState({ moderation: '', q: '' })
  const [recherche, setRecherche] = useState('')
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState('')
  const [actionEnCours, setActionEnCours] = useState(null)

  // petite attente avant d'interroger l'API pendant la frappe
  useEffect(() => {
    const minuteur = setTimeout(() => setFiltres((f) => ({ ...f, q: recherche.trim() })), 350)
    return () => clearTimeout(minuteur)
  }, [recherche])

  const charger = useCallback(async () => {
    try {
      setAnnonces(await listerAnnoncesModeration(filtres))
      setErreur('')
    } catch (e) {
      setErreur(messageErreur(e, 'Impossible de charger les annonces.'))
    } finally {
      setChargement(false)
    }
  }, [filtres])

  useEffect(() => {
    let ignore = false
    ;(async () => {
      try {
        const liste = await listerAnnoncesModeration(filtres)
        if (ignore) return
        setAnnonces(liste)
        setErreur('')
      } catch (e) {
        if (ignore) return
        setErreur(messageErreur(e, 'Impossible de charger les annonces.'))
      } finally {
        if (!ignore) setChargement(false)
      }
    })()
    return () => {
      ignore = true
    }
  }, [filtres])

  async function appliquer(annonce, action, libelle) {
    if (libelle === 'supprimer' && !window.confirm(`Supprimer définitivement « ${annonce.titre} » ?`)) return
    setActionEnCours(annonce.id)
    setSucces('')
    setErreur('')
    try {
      await action(annonce.id)
      setSucces(`Action « ${libelle} » effectuée.`)
      await charger()
    } catch (e) {
      setErreur(messageErreur(e))
    } finally {
      setActionEnCours(null)
    }
  }

  return (
    <div className="page-admin">
      <div className="entete-page">
        <h1>Modération des annonces</h1>
        <p>Masquez, restaurez ou supprimez les annonces publiées sur le marché agricole.</p>
      </div>

      {succes && <Message type="succes">{succes}</Message>}
      {erreur && <Message type="erreur">{erreur}</Message>}

      <div className="barre-filtres">
        <div className="champ champ-inline">
          <label htmlFor="mod-recherche">Recherche</label>
          <input
            id="mod-recherche"
            type="search"
            placeholder="Titre de l'annonce…"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
        <div className="champ champ-inline">
          <label htmlFor="mod-etat">État</label>
          <select
            id="mod-etat"
            value={filtres.moderation}
            onChange={(e) => setFiltres((f) => ({ ...f, moderation: e.target.value }))}
          >
            <option value="">Toutes</option>
            <option value="approuvee">Visibles</option>
            <option value="supprimee">Masquées</option>
          </select>
        </div>
      </div>

      {chargement ? (
        <div className="page-chargement"><Spinner taille={28} /></div>
      ) : annonces.length === 0 ? (
        <p className="vide">Aucune annonce ne correspond à ces critères.</p>
      ) : (
        <div className="tableau-defilant">
          <table className="tableau">
            <thead>
              <tr>
                <th>Annonce</th>
                <th>Vendeur</th>
                <th>Catégorie</th>
                <th>Prix</th>
                <th>État</th>
                <th className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {annonces.map((a) => {
                const masquee = a.moderation === 'supprimee'
                return (
                  <tr key={a.id}>
                    <td>
                      {a.titre}
                      {a.zone && <div className="cellule-secondaire">{a.zone}</div>}
                    </td>
                    <td>{a.vendeur_email}</td>
                    <td>{LIBELLES_CATEGORIE[a.categorie] || a.categorie}</td>
                    <td>{formatPrix.format(a.prix)} FCFA</td>
                    <td>
                      <span className={`badge ${masquee ? 'statut-suspendu' : 'statut-valide'}`}>
                        {masquee ? 'Masquée' : 'Visible'}
                      </span>
                    </td>
                    <td className="col-actions">
                      <div className="groupe-actions">
                        {masquee ? (
                          <button
                            type="button"
                            className="btn btn-petit btn-succes"
                            disabled={actionEnCours === a.id}
                            onClick={() => appliquer(a, restaurerAnnonce, 'restaurer')}
                          >
                            Restaurer
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-petit btn-attention"
                            disabled={actionEnCours === a.id}
                            onClick={() => appliquer(a, masquerAnnonce, 'masquer')}
                          >
                            Masquer
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-petit btn-danger"
                          disabled={actionEnCours === a.id}
                          onClick={() => appliquer(a, supprimerAnnonceAdmin, 'supprimer')}
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
