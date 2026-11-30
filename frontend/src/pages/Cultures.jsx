import { useEffect, useState } from 'react'
import BandeauApercu from '../components/common/BandeauApercu'
import Message from '../components/common/Message'
import Spinner from '../components/common/Spinner'
import ModalFormulaire from '../components/common/ModalFormulaire'
import { messageErreur, parcelles } from '../api/modulesService'

/* MODULE CULTURES — données réelles (API /api/parcelles/) */

const STATUTS = [
  { valeur: 'preparation', libelle: 'En préparation', classe: 'semis', base: 5 },
  { valeur: 'semee', libelle: 'Semée', classe: 'semis', base: 20 },
  { valeur: 'croissance', libelle: 'En croissance', classe: 'croissance', base: 60 },
  { valeur: 'recoltee', libelle: 'Récoltée', classe: 'recolte', base: 100 },
]

function formaterDate(iso) {
  if (!iso) return 'Non renseignée'
  return new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

function rappelRecolte(parcelle) {
  if (parcelle.statut === 'recoltee' || !parcelle.date_recolte_prevue) return null
  const jours = Math.ceil(
    (new Date(`${parcelle.date_recolte_prevue}T00:00:00`) - new Date().setHours(0, 0, 0, 0)) / 86400000,
  )
  if (jours < 0) return `Récolte en retard de ${-jours} jour${-jours > 1 ? 's' : ''}`
  if (jours === 0) return "Récolte prévue aujourd'hui"
  return `Récolte prévue dans ${jours} jour${jours > 1 ? 's' : ''}`
}

const CHAMPS = [
  { nom: 'nom', label: 'Nom de la parcelle', requis: true, aide: 'Ex. : Champ Nord' },
  { nom: 'culture', label: 'Culture', requis: true, aide: 'Ex. : mil, arachide, maïs' },
  { nom: 'superficie', label: 'Superficie (hectares)', type: 'number', requis: true, min: 0, aide: 'Estimation acceptée' },
  { nom: 'localisation', label: 'Localisation', aide: 'Ex. : Thiès' },
  { nom: 'date_semis', label: 'Date de semis', type: 'date', aide: '' },
  { nom: 'date_recolte_prevue', label: 'Récolte prévue', type: 'date', aide: 'Date estimée, modifiable' },
  {
    nom: 'statut',
    label: 'Statut',
    type: 'select',
    options: STATUTS.map((s) => ({ valeur: s.valeur, libelle: s.libelle })),
    aide: 'Choisissez l\'état actuel : préparation → semée → croissance → récoltée',
  },
  { nom: 'rendement_kg', label: 'Rendement obtenu (kg)', type: 'number', min: 0, aide: 'À remplir quand la parcelle est récoltée : quantité totale récoltée' },
  { nom: 'notes', label: 'Notes', type: 'textarea', pleineLargeur: true, aide: 'Qu\'est-ce qui semble spécial ? défis observés, astuces, météo notée...' },
]

const VIDE = {
  nom: '', culture: '', superficie: '', localisation: '',
  date_semis: '', date_recolte_prevue: '', statut: 'preparation', rendement_kg: '', notes: '',
}

const VUES = [
  { valeur: 'parcelles', libelle: 'Mes parcelles' },
  { valeur: 'calendrier', libelle: 'Calendrier des récoltes' },
  { valeur: 'rendements', libelle: 'Historique des rendements' },
]

const formatKg = new Intl.NumberFormat('fr-FR')

const nomCulture = (c = '') => {
  const s = c.trim().toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const CLASSE_STATUT = { preparation: 'attente', semee: 'info', croissance: 'ok', recoltee: 'neutre' }

function libelleMois(iso) {
  const texte = new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  return texte.charAt(0).toUpperCase() + texte.slice(1)
}

/** Regroupe les parcelles du calendrier par mois (elles arrivent déjà triées par date). */
function grouperParMois(parcellesCalendrier) {
  const mois = []
  parcellesCalendrier.forEach((p) => {
    const titre = libelleMois(p.date_recolte_prevue)
    let bloc = mois.find((m) => m.titre === titre)
    if (!bloc) {
      bloc = { titre, parcelles: [] }
      mois.push(bloc)
    }
    bloc.parcelles.push(p)
  })
  return mois
}

export default function Cultures() {
  const [liste, setListe] = useState([])
  const [calendrier, setCalendrier] = useState([])
  const [rendements, setRendements] = useState([])
  const [vue, setVue] = useState('parcelles')
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [filtre, setFiltre] = useState('Toutes')
  const [formulaire, setFormulaire] = useState(null) // null | 'nouvelle' | parcelle

  const [version, setVersion] = useState(0)
  const recharger = () => setVersion((v) => v + 1)

  useEffect(() => {
    let ignore = false
    ;(async () => {
      try {
        const [donnees, cal, rend] = await Promise.all([
          parcelles.lister(),
          parcelles.calendrier(),
          parcelles.historiqueRendements(),
        ])
        if (ignore) return
        setListe(donnees)
        setCalendrier(cal)
        setRendements(rend)
        setErreur('')
      } catch (e) {
        if (ignore) return
        setErreur(messageErreur(e, 'Impossible de charger les parcelles.'))
      } finally {
        if (!ignore) setChargement(false)
      }
    })()
    return () => {
      ignore = true
    }
  }, [version])

  async function enregistrer(valeurs) {
    const donnees = { ...valeurs }
    // les dates vides doivent être envoyées à null, pas à ''
    donnees.date_semis = donnees.date_semis || null
    donnees.date_recolte_prevue = donnees.date_recolte_prevue || null
    donnees.rendement_kg = donnees.rendement_kg === '' ? null : donnees.rendement_kg
    try {
      if (formulaire === 'nouvelle') await parcelles.creer(donnees)
      else await parcelles.modifier(formulaire.id, donnees)
    } catch (e) {
      throw new Error(messageErreur(e), { cause: e })
    }
    setFormulaire(null)
    recharger()
  }

  async function supprimer(parcelle) {
    if (!window.confirm(`Supprimer la parcelle « ${parcelle.nom} » ?`)) return
    try {
      await parcelles.supprimer(parcelle.id)
      recharger()
    } catch (e) {
      setErreur(messageErreur(e))
    }
  }

  const culturesUniques = ['Toutes', ...new Set(liste.map((p) => nomCulture(p.culture)))]
  const affichees = filtre === 'Toutes' ? liste : liste.filter((p) => nomCulture(p.culture) === filtre)
  const surfaceTotale = liste.reduce((total, p) => total + Number(p.superficie), 0)
  const enCours = liste.filter((p) => p.statut !== 'recoltee')
  const prochaine = enCours
    .filter((p) => p.date_recolte_prevue)
    .map((p) => p.date_recolte_prevue)
    .sort()[0]

  return (
    <div className="page-module">
      <BandeauApercu
        icone=""
        titre="Suivi des cultures"
        texte="Suivez vos parcelles de la semence à la récolte, anticipez chaque étape."
      />

      {erreur && <Message type="erreur">{erreur}</Message>}

      <div className="stats-module">
        <div className="stat-pilule">
          <span className="stat-pilule-valeur">{liste.length}</span>
          <span className="stat-pilule-libelle">Parcelles suivies</span>
        </div>
        <div className="stat-pilule">
          <span className="stat-pilule-valeur">{surfaceTotale.toFixed(1)} ha</span>
          <span className="stat-pilule-libelle">Surface totale</span>
        </div>
        <div className="stat-pilule">
          <span className="stat-pilule-valeur">
            {prochaine
              ? new Date(`${prochaine}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
              : '—'}
          </span>
          <span className="stat-pilule-libelle">Prochaine récolte</span>
        </div>
        <div className="stat-pilule">
          <span className="stat-pilule-valeur">{enCours.length}</span>
          <span className="stat-pilule-libelle">Cultures en cours</span>
        </div>
      </div>

      <div className="onglets-vue" role="tablist">
        {VUES.map((v) => (
          <button
            key={v.valeur}
            type="button"
            role="tab"
            aria-selected={vue === v.valeur}
            className={`onglet-vue ${vue === v.valeur ? 'actif' : ''}`}
            onClick={() => setVue(v.valeur)}
          >
            {v.libelle}
          </button>
        ))}
      </div>

      {vue === 'calendrier' && (
        <section className="calendrier-recoltes">
          {chargement ? (
            <Spinner taille={32} />
          ) : calendrier.length === 0 ? (
            <div className="etat-vide">
              <strong>Aucune récolte planifiée</strong>
              <p>Renseignez une date de récolte prévue sur vos parcelles pour les voir dans le calendrier.</p>
            </div>
          ) : (
            grouperParMois(calendrier).map((mois) => (
              <div key={mois.titre} className="calendrier-mois">
                <h3>{mois.titre}</h3>
                <ul className="calendrier-liste">
                  {mois.parcelles.map((p) => {
                    const rappel = rappelRecolte(p)
                    const date = new Date(`${p.date_recolte_prevue}T00:00:00`)
                    return (
                      <li key={p.id} className="calendrier-item">
                        <span className="calendrier-jour">
                          <strong>{date.getDate()}</strong>
                          <small>{date.toLocaleDateString('fr-FR', { weekday: 'short' })}</small>
                        </span>
                        <span className="calendrier-detail">
                          <strong>{p.nom} · {p.culture}</strong>
                          <small>{p.superficie} ha{p.localisation ? ` · ${p.localisation}` : ''}</small>
                        </span>
                        {rappel && <span className="calendrier-rappel">{rappel}</span>}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))
          )}
        </section>
      )}

      {vue === 'rendements' && (
        <section className="historique-rendements">
          {chargement ? (
            <Spinner taille={32} />
          ) : rendements.length === 0 ? (
            <div className="etat-vide">
              <strong>Aucun rendement enregistré</strong>
              <p>Passez une parcelle au statut « Récoltée » et saisissez la quantité récoltée (kg) pour construire votre historique.</p>
            </div>
          ) : (
            rendements.map((saison) => (
              <div key={saison.saison} className="saison-bloc">
                <h3>
                  Saison {saison.saison}
                  <span className="saison-total">{formatKg.format(saison.total_kg)} kg au total</span>
                </h3>
                <div className="tableau-defilant">
                  <table className="tableau">
                    <thead>
                      <tr>
                        <th>Parcelle</th>
                        <th>Culture</th>
                        <th>Surface</th>
                        <th>Récolté</th>
                        <th>Rendement</th>
                      </tr>
                    </thead>
                    <tbody>
                      {saison.parcelles.map((p) => (
                        <tr key={p.id}>
                          <td>{p.nom}</td>
                          <td>{p.culture}</td>
                          <td>{p.superficie} ha</td>
                          <td>{formatKg.format(p.rendement_kg)} kg</td>
                          <td>{p.rendement_kg_ha != null ? `${formatKg.format(p.rendement_kg_ha)} kg/ha` : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {vue === 'parcelles' && (
      <>
      <div className="filtres-module">
        {culturesUniques.map((culture) => (
          <button
            key={culture}
            type="button"
            className={`puce-filtre ${filtre === culture ? 'actif' : ''}`}
            onClick={() => setFiltre(culture)}
          >
            {culture}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-primaire btn-petit puce-action"
          onClick={() => setFormulaire('nouvelle')}
        >
          + Nouvelle parcelle
        </button>
      </div>

      {chargement ? (
        <Spinner taille={32} />
      ) : affichees.length === 0 ? (
        <div className="etat-vide">
          <strong>Aucune parcelle pour l'instant</strong>
          <p>Ajoutez votre première parcelle avec la culture, la superficie et la date de semis.</p>
        </div>
      ) : (
        <div className="carte-app tableau-defilant">
          <table className="tableau tableau-large">
            <thead>
              <tr>
                <th>Parcelle</th>
                <th>Culture</th>
                <th>Surface</th>
                <th>Statut</th>
                <th>Semis</th>
                <th>Récolte prévue</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {affichees.map((parcelle) => {
                const statut = STATUTS.find((s) => s.valeur === parcelle.statut) || STATUTS[0]
                const rappel = rappelRecolte(parcelle)
                return (
                  <tr key={parcelle.id}>
                    <td>
                      <strong>{parcelle.nom}</strong>
                      {parcelle.localisation && <div className="discret">{parcelle.localisation}</div>}
                    </td>
                    <td>{nomCulture(parcelle.culture)}</td>
                    <td>{Number(parcelle.superficie).toLocaleString('fr-FR')} ha</td>
                    <td>
                      <span className={`pastille pastille-${CLASSE_STATUT[parcelle.statut] || 'attente'}`}>
                        {statut.libelle}
                      </span>
                    </td>
                    <td>{formaterDate(parcelle.date_semis)}</td>
                    <td>
                      {formaterDate(parcelle.date_recolte_prevue)}
                      {rappel && <div className="discret">{rappel}</div>}
                      {parcelle.rendement_kg != null && (
                        <div className="discret">Rendement : {formatKg.format(parcelle.rendement_kg)} kg</div>
                      )}
                    </td>
                    <td className="cellule-actions">
                      <button type="button" className="lien-action" onClick={() => setFormulaire(parcelle)}>
                        Modifier
                      </button>
                      <button type="button" className="lien-action lien-danger" onClick={() => supprimer(parcelle)}>
                        Supprimer
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      </>
      )}

      {formulaire && (
        <ModalFormulaire
          titre={formulaire === 'nouvelle' ? 'Nouvelle parcelle' : 'Modifier la parcelle'}
          champs={CHAMPS}
          valeursInitiales={
            formulaire === 'nouvelle'
              ? VIDE
              : Object.fromEntries(CHAMPS.map((c) => [c.nom, formulaire[c.nom] ?? '']))
          }
          onSubmit={enregistrer}
          onFermer={() => setFormulaire(null)}
        />
      )}
    </div>
  )
}
