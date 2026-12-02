import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { alertes, animaux, annonces, parcelles, suivis } from '../api/modulesService'
import Spinner from '../components/common/Spinner'
import { Icone } from '../components/layout/Sidebar'
import TableauDeBordAdmin from './TableauDeBordAdmin'

const STATUTS = {
  preparation: { libelle: 'En préparation', classe: 'attente' },
  semee: { libelle: 'Semée', classe: 'info' },
  croissance: { libelle: 'En croissance', classe: 'ok' },
  recoltee: { libelle: 'Récoltée', classe: 'neutre' },
}

const nombre = (n) => Number(n || 0).toLocaleString('fr-FR')
const hectares = (n) => `${Number(n || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ha`
const cap = (t = '') => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()

function dateLongue(iso) {
  if (!iso) return '—'
  return new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function joursAvant(iso) {
  const jours = Math.round(
    (new Date(`${iso.slice(0, 10)}T00:00:00`) - new Date().setHours(0, 0, 0, 0)) / 86400000,
  )
  if (jours < 0) return `en retard de ${-jours} j`
  if (jours === 0) return "aujourd'hui"
  if (jours === 1) return 'demain'
  return `dans ${jours} j`
}

function Indicateur({ libelle, valeur, detail }) {
  return (
    <div className="kpi">
      <div className="kpi-libelle">{libelle}</div>
      <div className="kpi-valeur">{valeur}</div>
      {detail && <div className="kpi-detail">{detail}</div>}
    </div>
  )
}

const COULEURS_STATUT = {
  preparation: '#94a3b8',
  semee: '#0284c7',
  croissance: '#16a34a',
  recoltee: '#14532d',
}

function Repartition({ parcelles: liste }) {
  const total = liste.length
  const comptes = liste.reduce((acc, p) => {
    acc[p.statut] = (acc[p.statut] || 0) + 1
    return acc
  }, {})
  const entrees = Object.entries(comptes).sort((a, b) => b[1] - a[1])
  const enCours = total - (comptes.recoltee || 0)
  const pourcentEnCours = total ? Math.round((enCours / total) * 100) : 0

  return (
    <div className="carte-donut">
      <div className="donut" style={{ '--valeur': pourcentEnCours }}>
        <div className="donut-centre">
          <strong>{pourcentEnCours}%</strong>
          <span>en cours</span>
        </div>
      </div>
      <ul className="donut-legende">
        {entrees.map(([statut, n]) => (
          <li key={statut}>
            <span className="donut-puce" style={{ background: COULEURS_STATUT[statut] || '#94a3b8' }} />
            {(STATUTS[statut] || STATUTS.preparation).libelle}
            <strong>{n}</strong>
          </li>
        ))}
        {entrees.length === 0 && <li>Aucune parcelle enregistrée.</li>}
      </ul>
    </div>
  )
}

export default function TableauDeBord() {
  const { utilisateur } = useAuth()
  return utilisateur?.role === 'admin' ? <TableauDeBordAdmin /> : <TableauDeBordProducteur />
}

function TableauDeBordProducteur() {
  const { utilisateur } = useAuth()
  const estAcheteur = utilisateur?.role === 'acheteur'
  const [donnees, setDonnees] = useState(null)

  useEffect(() => {
    let actif = true
    const vide = (p) => p.catch(() => [])
    Promise.all([
      estAcheteur ? [] : vide(parcelles.lister()),
      estAcheteur ? [] : vide(animaux.lister()),
      estAcheteur ? [] : vide(suivis.lister()),
      vide(alertes.lister()),
      vide(annonces.lister({ mesAnnonces: true })),
    ]).then(([p, a, s, al, an]) => {
      if (actif) setDonnees({ p, a, s, al, an })
    })
    return () => {
      actif = false
    }
  }, [estAcheteur])

  const calculs = useMemo(() => {
    if (!donnees) return null
    const enCours = donnees.p.filter((x) => x.statut !== 'recoltee')
    const aujourdhui = new Date().setHours(0, 0, 0, 0)
    const dans7j = aujourdhui + 7 * 86400000
    const recoltes7j = enCours.filter((x) => {
      if (!x.date_recolte_prevue) return false
      const t = new Date(`${x.date_recolte_prevue}T00:00:00`).getTime()
      return t <= dans7j
    }).length
    const rendements = {}
    donnees.p
      .filter((x) => x.statut === 'recoltee' && x.rendement_kg)
      .forEach((x) => {
        const cle = cap(x.culture.trim())
        rendements[cle] = (rendements[cle] || 0) + Number(x.rendement_kg)
      })
    const soins = donnees.s
      .filter((x) => x.prochaine_echeance && new Date(`${x.prochaine_echeance}T00:00:00`).getTime() >= aujourdhui)
      .sort((a, b) => a.prochaine_echeance.localeCompare(b.prochaine_echeance))
    return {
      enCours,
      surface: enCours.reduce((t, x) => t + Number(x.superficie), 0),
      recoltes7j,
      tetes: donnees.a.reduce((t, x) => t + (x.effectif || 1), 0),
      annoncesActives: donnees.an.filter((x) => x.statut === 'disponible').length,
      rendements: Object.entries(rendements).sort((a, b) => b[1] - a[1]).slice(0, 6),
      soins,
      nonLues: donnees.al.filter((x) => !x.lue),
    }
  }, [donnees])

  if (!donnees || !calculs) return <Spinner />

  const maxRendement = Math.max(1, ...calculs.rendements.map(([, v]) => v))
  const parcellesAffichees = [...donnees.p]
    .sort((a, b) => (a.date_recolte_prevue || '9').localeCompare(b.date_recolte_prevue || '9'))
    .slice(0, 5)

  return (
    <div className="tdb">
      <div className="tdb-entete">
        <div>
          <h1>Tableau de bord</h1>
          <p>
            {utilisateur?.prenom ? `${utilisateur.prenom} ${utilisateur.nom || ''}`.trim() : 'Votre espace'}
            {' · '}
            {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        {!estAcheteur && (
          <Link to="/cultures" className="btn btn-primaire">+ Nouvelle parcelle</Link>
        )}
      </div>

      <section className="kpi-grille">
        {estAcheteur ? (
          <>
            <div className="kpi kpi-vedette">
              <span className="kpi-vedette-maj">● Aujourd’hui</span>
              <div className="kpi-libelle">Alertes non lues</div>
              <div className="kpi-valeur">{calculs.nonLues.length}</div>
            </div>
            <Indicateur libelle="Mes annonces actives" valeur={calculs.annoncesActives} />
          </>
        ) : (
          <>
            <div className="kpi kpi-vedette">
              <span className="kpi-vedette-maj">● Prochaine récolte</span>
              <div className="kpi-libelle">
                {parcellesAffichees[0] ? `${cap(parcellesAffichees[0].culture)} · ${parcellesAffichees[0].nom}` : 'Aucune parcelle'}
              </div>
              <div className="kpi-valeur">
                {parcellesAffichees[0] ? joursAvant(parcellesAffichees[0].date_recolte_prevue) : '—'}
              </div>
              <div className="kpi-detail">
                {parcellesAffichees[0] ? dateLongue(parcellesAffichees[0].date_recolte_prevue) : 'Ajoutez votre première parcelle'}
              </div>
            </div>
            <Indicateur
              libelle="Surface en culture"
              valeur={hectares(calculs.surface)}
              detail={`${calculs.enCours.length} parcelle${calculs.enCours.length > 1 ? 's' : ''} en cours`}
            />
            <Indicateur
              libelle="Récoltes à venir"
              valeur={calculs.recoltes7j}
              detail="dans les 7 prochains jours"
            />
            <Indicateur
              libelle="Animaux suivis"
              valeur={nombre(calculs.tetes)}
              detail={`${donnees.a.length} fiche${donnees.a.length > 1 ? 's' : ''}`}
            />
            <Indicateur
              libelle="Annonces en ligne"
              valeur={calculs.annoncesActives}
              detail="visibles sur le marché"
            />
          </>
        )}
      </section>

      <div className="tdb-colonnes">
        <div className="tdb-principal">
          {!estAcheteur && (
            <section className="carte-app">
              <div className="carte-app-tete">
                <h2>Mes parcelles</h2>
                <Link to="/cultures">Tout voir</Link>
              </div>
              {parcellesAffichees.length === 0 ? (
                <div className="vide">
                  <p>Aucune parcelle enregistrée.</p>
                  <Link to="/cultures" className="btn btn-secondaire">Ajouter une parcelle</Link>
                </div>
              ) : (
                <div className="tableau-defilant">
                  <table className="tableau">
                    <thead>
                      <tr>
                        <th>Parcelle</th>
                        <th>Culture</th>
                        <th>Surface</th>
                        <th>Statut</th>
                        <th>Récolte prévue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parcellesAffichees.map((p) => {
                        const st = STATUTS[p.statut] || STATUTS.preparation
                        return (
                          <tr key={p.id}>
                            <td><strong>{p.nom}</strong></td>
                            <td>{cap(p.culture)}</td>
                            <td>{hectares(p.superficie)}</td>
                            <td><span className={`pastille pastille-${st.classe}`}>{st.libelle}</span></td>
                            <td>{dateLongue(p.date_recolte_prevue)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {!estAcheteur && (
            <section className="carte-app">
              <div className="carte-app-tete">
                <h2>Rendement par culture</h2>
                <span className="discret">Parcelles récoltées, en kg</span>
              </div>
              {calculs.rendements.length === 0 ? (
                <div className="vide">
                  <p>Les rendements apparaîtront ici une fois vos premières récoltes saisies.</p>
                </div>
              ) : (
                <ul className="barres">
                  {calculs.rendements.map(([culture, kg]) => (
                    <li key={culture}>
                      <span className="barres-nom">{culture}</span>
                      <span className="barres-piste">
                        <span className="barres-rempli" style={{ width: `${(kg / maxRendement) * 100}%` }} />
                      </span>
                      <span className="barres-valeur">{nombre(kg)} kg</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {estAcheteur && (
            <section className="carte-app">
              <div className="carte-app-tete"><h2>Marché</h2></div>
              <div className="vide">
                <p>Parcourez les annonces des producteurs de votre région.</p>
                <Link to="/marche" className="btn btn-primaire">Voir les annonces</Link>
              </div>
            </section>
          )}
        </div>

        <div className="tdb-lateral">
          {!estAcheteur && donnees.p.length > 0 && (
            <section className="carte-app">
              <div className="carte-app-tete"><h2>Répartition des parcelles</h2></div>
              <Repartition parcelles={donnees.p} />
            </section>
          )}

          <section className="carte-app">
            <div className="carte-app-tete">
              <h2>Alertes</h2>
              <Link to="/alertes">Tout voir</Link>
            </div>
            {calculs.nonLues.length === 0 ? (
              <div className="vide"><p>Aucune alerte non lue.</p></div>
            ) : (
              <ul className="liste-simple liste-transactions">
                {calculs.nonLues.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <span className="transaction-icone" aria-hidden="true"><Icone nom="alertes" taille={16} /></span>
                    <span className="transaction-texte">
                      <strong>{a.titre}</strong>
                      <span className="discret">{dateLongue(a.date_creation)}</span>
                    </span>
                    <span className="pastille pastille-attente">Non lue</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {!estAcheteur && (
            <section className="carte-app">
              <div className="carte-app-tete">
                <h2>Soins à prévoir</h2>
                <Link to="/elevage">Élevage</Link>
              </div>
              {calculs.soins.length === 0 ? (
                <div className="vide"><p>Aucun soin planifié.</p></div>
              ) : (
                <ul className="liste-simple liste-transactions">
                  {calculs.soins.slice(0, 4).map((s) => (
                    <li key={s.id}>
                      <span className="transaction-icone" aria-hidden="true"><Icone nom="elevage" taille={16} /></span>
                      <span className="transaction-texte">
                        <strong>{cap(s.type)}</strong>
                        <span className="discret">{dateLongue(s.prochaine_echeance)}</span>
                      </span>
                      <span className="pastille pastille-info">{joursAvant(s.prochaine_echeance)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {!estAcheteur && (
            <section className="carte-app carte-promo">
              <h3>Ajoutez une annonce</h3>
              <p>Vos récoltes récentes peuvent déjà intéresser des acheteurs sur le marché.</p>
              <Link to="/marche" className="btn btn-primaire btn-petit">Publier une annonce</Link>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
