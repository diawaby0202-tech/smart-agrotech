import { useEffect, useState } from 'react'
import imgMil from '../assets/img/culture-mil.jpeg'
import imgTomates from '../assets/img/marche-tomates.jpeg'
import imgBoeuf from '../assets/img/elevage-bovin.jpeg'
import imgOignons from '../assets/img/marche-oignons.jpeg'
import imgMarche from '../assets/img/marche.jpg'
import BandeauApercu from '../components/common/BandeauApercu'
import Message from '../components/common/Message'
import Spinner from '../components/common/Spinner'
import ModalFormulaire from '../components/common/ModalFormulaire'
import { useAuth } from '../context/AuthContext'
import { annonces, messageErreur } from '../api/modulesService'
import '../styles-modules.css'

/* MODULE MARCHÉ — données réelles (API /api/annonces/) */

const CATEGORIES = [
  { valeur: 'cereales', libelle: 'Céréales', emoji: '', image: imgMil },
  { valeur: 'legumes', libelle: 'Légumes', emoji: '', image: imgTomates },
  { valeur: 'fruits', libelle: 'Fruits', emoji: '', image: imgOignons },
  { valeur: 'betail', libelle: 'Bétail', emoji: '', image: imgBoeuf },
  { valeur: 'intrants', libelle: 'Intrants / matériel', emoji: '', image: imgMarche },
  { valeur: 'autre', libelle: 'Autre', emoji: '', image: imgMarche },
]
const parCategorie = Object.fromEntries(CATEGORIES.map((c) => [c.valeur, c]))
const formatPrix = new Intl.NumberFormat('fr-FR')

const CHAMPS = [
  { nom: 'titre', label: 'Titre de l\'annonce', requis: true, pleineLargeur: true, aide: 'exemple : 50 kg de mil, 3 tetes de boeufs... ce qui vous interesse d\'acheter ou de vendre' },
  {
    nom: 'categorie', label: 'Catégorie', type: 'select',
    options: CATEGORIES.map((c) => ({ valeur: c.valeur, libelle: c.libelle })),
    aide: 'Choisissez le type de produit : cereales, legumes, betail, intrants...',
  },
  { nom: 'prix', label: 'Prix (FCFA)', type: 'number', min: 0, requis: true, aide: 'prix au detail - leavez 0 si vous demandez un devis' },
  { nom: 'quantite', label: 'Quantite (ex. 50 kg, 3 tetes)', aide: 'la quantite disponible - optionnel si vous discutez du prix a l unite' },
  { nom: 'zone', label: 'Zone / ville', aide: 'ex. : Dakar, Thiès, Kaolack... localisation pour les acheteurs proches' },
  { nom: 'image', label: 'Photo (5 Mo maximum)', type: 'file', pleineLargeur: true, aide: 'une photo claire aide beaucoup - jpg ou png de preference' },
  { nom: 'description', label: 'Description', type: 'textarea', pleineLargeur: true, aide: 'décrivez l\'etat, la qualité, ce qui le rend spécial... les acheteurs apprécient les détails' },
]

export default function Marche() {
  const { utilisateur } = useAuth()
  const peutVendre = utilisateur?.role === 'producteur' || utilisateur?.role === 'admin'

  const [liste, setListe] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [recherche, setRecherche] = useState('')
  const [rechercheEnvoyee, setRechercheEnvoyee] = useState('')
  const [categorie, setCategorie] = useState('')
  const [mesAnnonces, setMesAnnonces] = useState(false)
  const [zone, setZone] = useState('')
  const [prixMin, setPrixMin] = useState('')
  const [prixMax, setPrixMax] = useState('')
  const [avances, setAvances] = useState({ zone: '', prixMin: '', prixMax: '' })
  const [formulaire, setFormulaire] = useState(null) // null | 'nouvelle' | annonce
  const [telephoneVisible, setTelephoneVisible] = useState(null)

  // petite attente avant d'interroger l'API pendant la frappe
  useEffect(() => {
    const minuteur = setTimeout(() => setRechercheEnvoyee(recherche.trim()), 350)
    return () => clearTimeout(minuteur)
  }, [recherche])

  // même attente pour les filtres zone et prix (RF-17)
  useEffect(() => {
    const minuteur = setTimeout(
      () => setAvances({ zone: zone.trim(), prixMin, prixMax }),
      350,
    )
    return () => clearTimeout(minuteur)
  }, [zone, prixMin, prixMax])

  const [version, setVersion] = useState(0)
  const recharger = () => setVersion((v) => v + 1)

  useEffect(() => {
    let ignore = false
    ;(async () => {
      try {
        const donnees = await annonces.lister({
          q: rechercheEnvoyee, categorie, mesAnnonces,
          zone: avances.zone, prixMin: avances.prixMin, prixMax: avances.prixMax,
        })
        if (ignore) return
        setListe(donnees)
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
  }, [rechercheEnvoyee, categorie, mesAnnonces, avances, version])

  async function enregistrer(valeurs) {
    try {
      if (formulaire === 'nouvelle') {
        const donnees = new FormData()
        Object.entries(valeurs).forEach(([cle, valeur]) => {
          if (valeur !== null && valeur !== '' && valeur !== undefined) donnees.append(cle, valeur)
        })
        await annonces.creer(donnees)
      } else {
        const { image, ...texte } = valeurs
        if (image instanceof File) {
          const donnees = new FormData()
          Object.entries(texte).forEach(([cle, valeur]) => donnees.append(cle, valeur ?? ''))
          donnees.append('image', image)
          await annonces.modifier(formulaire.id, donnees)
        } else {
          await annonces.modifier(formulaire.id, texte)
        }
      }
    } catch (e) {
      throw new Error(messageErreur(e), { cause: e })
    }
    setFormulaire(null)
    recharger()
  }

  async function changerStatut(annonce, statut) {
    try {
      await annonces.modifier(annonce.id, { statut })
      recharger()
    } catch (e) {
      setErreur(messageErreur(e))
    }
  }

  async function supprimer(annonce) {
    if (!window.confirm(`Supprimer l'annonce « ${annonce.titre} » ?`)) return
    try {
      await annonces.supprimer(annonce.id)
      recharger()
    } catch (e) {
      setErreur(messageErreur(e))
    }
  }

  return (
    <div className="page-module">
      <BandeauApercu
        titre="Marché"
        texte="Annonces des producteurs : achetez et vendez directement."
      />

      <div className="barre-recherche-marche">
        <input
          type="search"
          placeholder="Rechercher un produit"
          aria-label="Rechercher une annonce"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
                {peutVendre && (
          <button
            type="button"
            className="btn btn-primaire btn-petit puce-action"
            onClick={() => setFormulaire('nouvelle')}
          >
            + Publier une annonce
          </button>
        )}
      </div>

      <div className="filtres-module">
        <button
          type="button"
          className={`puce-filtre ${categorie === '' ? 'actif' : ''}`}
          onClick={() => setCategorie('')}
        >
          Tout
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.valeur}
            type="button"
            className={`puce-filtre ${categorie === c.valeur ? 'actif' : ''}`}
            onClick={() => setCategorie(c.valeur)}
          >
            {c.libelle}
          </button>
        ))}
        {peutVendre && (
          <label className="case-mes-annonces">
            <input
              type="checkbox"
              checked={mesAnnonces}
              onChange={(e) => setMesAnnonces(e.target.checked)}
            />
            Mes annonces
          </label>
        )}
      </div>

      <div className="filtres-avances">
        <input
          type="text"
          placeholder="Zone / ville (ex. Thiès)"
          aria-label="Filtrer par zone"
          value={zone}
          onChange={(e) => setZone(e.target.value)}
        />
        <input
          type="number"
          min="0"
          placeholder="Prix min (FCFA)"
          aria-label="Prix minimum"
          value={prixMin}
          onChange={(e) => setPrixMin(e.target.value)}
        />
        <input
          type="number"
          min="0"
          placeholder="Prix max (FCFA)"
          aria-label="Prix maximum"
          value={prixMax}
          onChange={(e) => setPrixMax(e.target.value)}
        />
        {(zone || prixMin || prixMax) && (
          <button
            type="button"
            className="btn btn-fantome btn-petit"
            onClick={() => { setZone(''); setPrixMin(''); setPrixMax('') }}
          >
            Effacer les filtres
          </button>
        )}
      </div>

      {erreur && <Message type="erreur">{erreur}</Message>}

      {chargement ? (
        <Spinner taille={32} />
      ) : liste.length === 0 ? (
        <div className="etat-vide">
          <strong>Aucune annonce pour l'instant</strong>
          <p>{peutVendre ? 'Publiez votre première annonce pour la rendre visible aux acheteurs.' : 'Essayez des filtres plus larges ou revenez plus tard.'}</p>
        </div>
      ) : (
        <div className="mc-grille">
          {liste.map((annonce) => {
            const cat = parCategorie[annonce.categorie] || parCategorie.autre
            const image = annonce.image || annonce.photo
            const disponible = annonce.statut === 'disponible'
            return (
              <article key={annonce.id} className={`mc ${disponible ? '' : 'mc-inactive'}`}>
                <div className="mc-photo">
                  {image ? (
                    <img src={image} alt={annonce.titre} loading="lazy" />
                  ) : (
                    <div className="mc-photo-vide" aria-hidden="true" />
                  )}
                  <span className="mc-badge">{cat.libelle}</span>
                  {!disponible && (
                    <span className="mc-statut">{annonce.statut === 'vendue' ? 'Vendue' : 'Retirée'}</span>
                  )}
                </div>
                <div className="mc-corps">
                  <h3 className="mc-titre">{annonce.titre}</h3>
                  <p className="mc-prix">{formatPrix.format(annonce.prix)} FCFA</p>
                  <p className="mc-meta">
                    {[annonce.quantite && `Qté : ${annonce.quantite}`, annonce.zone].filter(Boolean).join(' · ') || '\u00a0'}
                  </p>
                  <p className="mc-meta mc-vendeur">{annonce.vendeur_nom}</p>

                  {annonce.est_proprietaire ? (
                    <div className="mc-actions">
                      <button
                        type="button"
                        className="lien-action"
                        onClick={() => changerStatut(annonce, disponible ? 'vendue' : 'disponible')}
                      >
                        {disponible ? 'Vendue' : 'Remettre'}
                      </button>
                      <button type="button" className="lien-action" onClick={() => setFormulaire(annonce)}>Modifier</button>
                      <button type="button" className="lien-action lien-danger" onClick={() => supprimer(annonce)}>Supprimer</button>
                    </div>
                  ) : telephoneVisible === annonce.id ? (
                    annonce.vendeur_telephone ? (
                      <a className="mc-bouton" href={`tel:${annonce.vendeur_telephone}`}>
                        {annonce.vendeur_telephone}
                      </a>
                    ) : (
                      <p className="mc-meta">Numéro non renseigné.</p>
                    )
                  ) : (
                    <button type="button" className="mc-bouton" onClick={() => setTelephoneVisible(annonce.id)}>
                      Contacter
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {formulaire && (
        <ModalFormulaire
          titre={formulaire === 'nouvelle' ? 'Publier une annonce' : "Modifier l'annonce"}
          champs={CHAMPS}
          valeursInitiales={
            formulaire === 'nouvelle'
              ? { titre: '', categorie: 'cereales', prix: '', quantite: '', zone: '', image: null, description: '' }
              : {
                  titre: formulaire.titre, categorie: formulaire.categorie, prix: formulaire.prix,
                  quantite: formulaire.quantite, zone: formulaire.zone, image: null,
                  description: formulaire.description,
                }
          }
          libelleBouton={formulaire === 'nouvelle' ? 'Publier' : 'Enregistrer'}
          onSubmit={enregistrer}
          onFermer={() => setFormulaire(null)}
        />
      )}
    </div>
  )
}
