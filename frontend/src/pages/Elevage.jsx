import { useEffect, useState } from 'react'
import BandeauApercu from '../components/common/BandeauApercu'
import Message from '../components/common/Message'
import Spinner from '../components/common/Spinner'
import ModalFormulaire from '../components/common/ModalFormulaire'
import { animaux, messageErreur, pesees, reproductions, suivis } from '../api/modulesService'

/* MODULE ÉLEVAGE — données réelles (API /api/animaux/ et /api/suivis-sanitaires/) */

const TYPES_SUIVI = [
  { valeur: 'vaccination', libelle: 'Vaccination' },
  { valeur: 'traitement', libelle: 'Traitement' },
  { valeur: 'visite', libelle: 'Visite vétérinaire' },
]
const libelleType = Object.fromEntries(TYPES_SUIVI.map((t) => [t.valeur, t.libelle]))
const libelleEtat = { bon: 'Bonne santé', attention: 'À surveiller', critique: 'Urgent' }
const classeEtat = { bon: 'ok', attention: 'attente', critique: 'danger' }

function aujourdhui() {
  return new Date().toISOString().slice(0, 10)
}

function formaterDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
}

function ecartJours(iso) {
  return Math.round((new Date(`${iso}T00:00:00`) - new Date(`${aujourdhui()}T00:00:00`)) / 86400000)
}

function ageAnimal(naissance) {
  if (!naissance) return 'Âge non renseigné'
  const mois = Math.floor((Date.now() - new Date(naissance)) / (30.44 * 86400000))
  if (mois < 0) return 'Âge non renseigné'
  if (mois < 12) return `${mois} mois`
  const ans = Math.floor(mois / 12)
  return `${ans} an${ans > 1 ? 's' : ''}`
}

const CHAMPS_ANIMAL = [
  { nom: 'espece', label: 'Espèce', requis: true, aide: 'Ex. : chèvre, mouton, poule' },
  { nom: 'race', label: 'Race', aide: 'Facultatif' },
  { nom: 'identifiant', label: 'Identifiant / nom du lot', aide: 'Ex. : Lot A' },
  { nom: 'effectif', label: 'Effectif', type: 'number', min: 1, requis: true, aide: '1 = un animal seul, ou le nombre t\'êtes dans le lot' },
  { nom: 'date_naissance', label: 'Date de naissance', type: 'date', aide: 'Date approximative acceptée' },
  { nom: 'notes', label: 'Notes', type: 'textarea', pleineLargeur: true, aide: 'Observations utiles' },
]
const CHAMPS_SUIVI = [
  {
    nom: 'type', label: 'Type de soin', type: 'select',
    options: TYPES_SUIVI,
    aide: '',
  },
  { nom: 'date', label: 'Date du soin', type: 'date', requis: true, aide: '' },
  { nom: 'prochaine_echeance', label: 'Prochaine échéance', type: 'date', aide: 'Laisser vide si inconnue' },
  { nom: 'description', label: 'Description', type: 'textarea', pleineLargeur: true, aide: 'Produit utilisé, dose, observations' },
]
const CHAMPS_REPRO = [
  { nom: 'date_saillie', label: 'Date de saillie / insémination', type: 'date', requis: true, aide: '' },
  { nom: 'date_mise_bas_prevue', label: 'Mise bas prévue', type: 'date', aide: 'Laisser vide si inconnue' },
  { nom: 'date_mise_bas', label: 'Mise bas réelle', type: 'date', aide: '' },
  { nom: 'nb_petits', label: 'Nombre de petits', type: 'number', min: 0, aide: '' },
  { nom: 'notes', label: 'Notes', type: 'textarea', pleineLargeur: true, aide: 'Observations utiles' },
]
const CHAMPS_PESEE = [
  { nom: 'date', label: 'Date de la pesée', type: 'date', requis: true, aide: '' },
  { nom: 'poids_kg', label: 'Poids moyen (kg)', type: 'number', min: 0, requis: true, aide: 'Pour un lot : poids moyen par animal' },
]

export default function Elevage() {
  const [liste, setListe] = useState([])
  const [soins, setSoins] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [especeActive, setEspeceActive] = useState('Tous')
  const [formAnimal, setFormAnimal] = useState(null) // null | 'nouveau' | animal
  const [formSoin, setFormSoin] = useState(null) // null | animal
  const [reproductionsListe, setReproductionsListe] = useState([])
  const [peseesListe, setPeseesListe] = useState([])
  const [formRepro, setFormRepro] = useState(null) // null | animal
  const [formPesee, setFormPesee] = useState(null) // null | animal

  const [version, setVersion] = useState(0)
  const recharger = () => setVersion((v) => v + 1)

  useEffect(() => {
    let ignore = false
    ;(async () => {
      try {
        const [a, s, r, p] = await Promise.all([
          animaux.lister(),
          suivis.lister(),
          reproductions.lister(),
          pesees.lister(),
        ])
        if (ignore) return
        setListe(a)
        setSoins(s)
        setReproductionsListe(r)
        setPeseesListe(p)
        setErreur('')
      } catch (e) {
        if (ignore) return
        setErreur(messageErreur(e, "Impossible de charger l'élevage."))
      } finally {
        if (!ignore) setChargement(false)
      }
    })()
    return () => {
      ignore = true
    }
  }, [version])

  /** Prochain soin à venir (ou en retard) d'un animal, d'après ses suivis. */
  function prochainSoin(animal) {
    const aVenir = soins
      .filter((s) => s.animal === animal.id && s.prochaine_echeance)
      .sort((a, b) => a.prochaine_echeance.localeCompare(b.prochaine_echeance))
    // on ignore une échéance déjà couverte par un soin plus récent du même type
    return aVenir.find((s) => {
      const plusRecent = soins.some(
        (autre) => autre.animal === animal.id && autre.type === s.type && autre.date > s.date,
      )
      return !plusRecent
    })
  }

  function etatAnimal(animal) {
    const soin = prochainSoin(animal)
    if (!soin) return 'bon'
    const ecart = ecartJours(soin.prochaine_echeance)
    if (ecart < 0) return 'critique'
    if (ecart <= 7) return 'attention'
    return 'bon'
  }

  async function enregistrerAnimal(valeurs) {
    const donnees = { ...valeurs, date_naissance: valeurs.date_naissance || null }
    try {
      if (formAnimal === 'nouveau') await animaux.creer(donnees)
      else await animaux.modifier(formAnimal.id, donnees)
    } catch (e) {
      throw new Error(messageErreur(e), { cause: e })
    }
    setFormAnimal(null)
    recharger()
  }

  async function enregistrerSoin(valeurs) {
    try {
      await suivis.creer({
        ...valeurs,
        animal: formSoin.id,
        prochaine_echeance: valeurs.prochaine_echeance || null,
      })
    } catch (e) {
      throw new Error(messageErreur(e), { cause: e })
    }
    setFormSoin(null)
    recharger()
  }

  /** Dernière pesée et évolution depuis la pesée précédente (suivi de la croissance). */
  function croissance(animal) {
    const mesures = peseesListe
      .filter((p) => p.animal === animal.id)
      .sort((a, b) => b.date.localeCompare(a.date))
    if (mesures.length === 0) return null
    const [derniere, precedente] = mesures
    const poids = Number(derniere.poids_kg)
    let evolution = ''
    if (precedente) {
      const ecart = poids - Number(precedente.poids_kg)
      evolution = ` (${ecart >= 0 ? '+' : ''}${ecart.toFixed(1)} kg)`
    }
    return `${poids} kg le ${formaterDate(derniere.date)}${evolution}`
  }

  /** Reproduction en cours (mise bas à venir) ou dernière mise bas connue. */
  function reproduction(animal) {
    const cycles = reproductionsListe.filter((r) => r.animal === animal.id)
    const enCours = cycles
      .filter((r) => !r.date_mise_bas)
      .sort((a, b) => b.date_saillie.localeCompare(a.date_saillie))[0]
    if (enCours) {
      if (!enCours.date_mise_bas_prevue) return `Saillie le ${formaterDate(enCours.date_saillie)}`
      const ecart = ecartJours(enCours.date_mise_bas_prevue)
      const quand = ecart < 0 ? `en retard de ${-ecart} j` : ecart === 0 ? "aujourd'hui" : `dans ${ecart} j`
      return `Mise bas prévue le ${formaterDate(enCours.date_mise_bas_prevue)} (${quand})`
    }
    const derniere = cycles
      .filter((r) => r.date_mise_bas)
      .sort((a, b) => b.date_mise_bas.localeCompare(a.date_mise_bas))[0]
    if (derniere) {
      const petits = derniere.nb_petits != null ? ` · ${derniere.nb_petits} petit${derniere.nb_petits > 1 ? 's' : ''}` : ''
      return `Dernière mise bas le ${formaterDate(derniere.date_mise_bas)}${petits}`
    }
    return null
  }

  async function enregistrerRepro(valeurs) {
    try {
      await reproductions.creer({
        ...valeurs,
        animal: formRepro.id,
        date_mise_bas_prevue: valeurs.date_mise_bas_prevue || null,
        date_mise_bas: valeurs.date_mise_bas || null,
        nb_petits: valeurs.nb_petits === '' ? null : valeurs.nb_petits,
      })
    } catch (e) {
      throw new Error(messageErreur(e), { cause: e })
    }
    setFormRepro(null)
    recharger()
  }

  async function enregistrerPesee(valeurs) {
    try {
      await pesees.creer({ ...valeurs, animal: formPesee.id })
    } catch (e) {
      throw new Error(messageErreur(e), { cause: e })
    }
    setFormPesee(null)
    recharger()
  }

  async function supprimer(animal) {
    if (!window.confirm(`Supprimer la fiche « ${animal.identifiant || animal.espece} » et ses soins ?`)) return
    try {
      await animaux.supprimer(animal.id)
      recharger()
    } catch (e) {
      setErreur(messageErreur(e))
    }
  }

  const especes = ['Tous', ...new Set(liste.map((a) => a.espece))]
  const affiches = especeActive === 'Tous' ? liste : liste.filter((a) => a.espece === especeActive)
  const totalTetes = liste.reduce((total, a) => total + a.effectif, 0)
  const soinsProches = liste.filter((a) => etatAnimal(a) !== 'bon').length

  return (
    <div className="page-module">
      <BandeauApercu
        titre="Élevage"
        texte="Fiches des animaux, soins, pesées et reproduction."
      />

      {erreur && <Message type="erreur">{erreur}</Message>}

      <div className="stats-module">
        <div className="stat-pilule">
          <span className="stat-pilule-valeur">{liste.length}</span>
          <span className="stat-pilule-libelle">Fiches suivies</span>
        </div>
        <div className="stat-pilule">
          <span className="stat-pilule-valeur">{totalTetes}</span>
          <span className="stat-pilule-libelle">Têtes au total</span>
        </div>
        <div className="stat-pilule stat-alerte">
          <span className="stat-pilule-valeur">{soinsProches}</span>
          <span className="stat-pilule-libelle">Soin à prévoir (7 j)</span>
        </div>
        <div className="stat-pilule">
          <span className="stat-pilule-valeur">{soins.length}</span>
          <span className="stat-pilule-libelle">Soins enregistrés</span>
        </div>
      </div>

      <div className="filtres-module">
        {especes.map((espece) => (
          <button
            key={espece}
            type="button"
            className={`puce-filtre ${especeActive === espece ? 'actif' : ''}`}
            onClick={() => setEspeceActive(espece)}
          >
            {espece}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-primaire btn-petit puce-action"
          onClick={() => setFormAnimal('nouveau')}
        >
          + Ajouter un animal
        </button>
      </div>

      {chargement ? (
        <Spinner taille={32} />
      ) : affiches.length === 0 ? (
        <div className="etat-vide">
          <strong>Aucun animal enregistré</strong>
          <p>Cliquez sur « + Ajouter un animal » pour créer votre première fiche.</p>
        </div>
      ) : (
        <div className="carte-app tableau-defilant">
          <table className="tableau tableau-large">
            <thead>
              <tr>
                <th>Animal</th>
                <th>Espèce</th>
                <th>Âge</th>
                <th>État</th>
                <th>Prochain soin</th>
                <th>Suivi</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {affiches.map((animal) => {
                const etat = etatAnimal(animal)
                const soin = prochainSoin(animal)
                const ecart = soin ? ecartJours(soin.prochaine_echeance) : null
                const poidsTexte = croissance(animal)
                const reproTexte = reproduction(animal)
                return (
                  <tr key={animal.id}>
                    <td>
                      <strong>{animal.identifiant || animal.espece}</strong>
                      {animal.effectif > 1 && <div className="discret">{animal.effectif} têtes</div>}
                    </td>
                    <td>{animal.espece}{animal.race ? ` · ${animal.race}` : ''}</td>
                    <td>{ageAnimal(animal.date_naissance)}</td>
                    <td>
                      <span className={`pastille pastille-${classeEtat[etat]}`}>{libelleEtat[etat]}</span>
                    </td>
                    <td>
                      {soin ? (
                        <>
                          {libelleType[soin.type]}
                          <div className="discret">
                            {formaterDate(soin.prochaine_echeance)}
                            {ecart < 0 ? ` · en retard de ${-ecart} j` : ecart === 0 ? " · aujourd'hui" : ` · dans ${ecart} j`}
                          </div>
                        </>
                      ) : (
                        <span className="discret">Aucun soin planifié</span>
                      )}
                    </td>
                    <td>
                      {poidsTexte && <div>Pesée : {poidsTexte}</div>}
                      {reproTexte && <div className="discret">{reproTexte}</div>}
                      {!poidsTexte && !reproTexte && <span className="discret">—</span>}
                    </td>
                    <td className="cellule-actions">
                      <button type="button" className="lien-action" onClick={() => setFormSoin(animal)}>+ Soin</button>
                      <button type="button" className="lien-action" onClick={() => setFormPesee(animal)}>+ Pesée</button>
                      <button type="button" className="lien-action" onClick={() => setFormRepro(animal)}>+ Reproduction</button>
                      <button type="button" className="lien-action" onClick={() => setFormAnimal(animal)}>Modifier</button>
                      <button type="button" className="lien-action lien-danger" onClick={() => supprimer(animal)}>Supprimer</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {formAnimal && (
        <ModalFormulaire
          titre={formAnimal === 'nouveau' ? 'Ajouter un animal' : "Modifier l'animal"}
          champs={CHAMPS_ANIMAL}
          valeursInitiales={
            formAnimal === 'nouveau'
              ? { espece: '', race: '', identifiant: '', effectif: 1, date_naissance: '', notes: '' }
              : Object.fromEntries(CHAMPS_ANIMAL.map((c) => [c.nom, formAnimal[c.nom] ?? '']))
          }
          onSubmit={enregistrerAnimal}
          onFermer={() => setFormAnimal(null)}
        />
      )}

      {formPesee && (
        <ModalFormulaire
          titre={`Nouvelle pesée — ${formPesee.identifiant || formPesee.espece}`}
          champs={CHAMPS_PESEE}
          valeursInitiales={{ date: aujourdhui(), poids_kg: '' }}
          libelleBouton="Enregistrer la pesée"
          onSubmit={enregistrerPesee}
          onFermer={() => setFormPesee(null)}
        />
      )}

      {formRepro && (
        <ModalFormulaire
          titre={`Reproduction — ${formRepro.identifiant || formRepro.espece}`}
          champs={CHAMPS_REPRO}
          valeursInitiales={{
            date_saillie: aujourdhui(), date_mise_bas_prevue: '', date_mise_bas: '', nb_petits: '', notes: '',
          }}
          libelleBouton="Enregistrer"
          onSubmit={enregistrerRepro}
          onFermer={() => setFormRepro(null)}
        />
      )}

      {formSoin && (
        <ModalFormulaire
          titre={`Nouveau soin — ${formSoin.identifiant || formSoin.espece}`}
          champs={CHAMPS_SUIVI}
          valeursInitiales={{ type: 'vaccination', date: aujourdhui(), prochaine_echeance: '', description: '' }}
          libelleBouton="Enregistrer le soin"
          onSubmit={enregistrerSoin}
          onFermer={() => setFormSoin(null)}
        />
      )}
    </div>
  )
}
