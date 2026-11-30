import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenirStatistiques } from '../api/adminService'
import Spinner from '../components/common/Spinner'

const nombre = (n) => Number(n || 0).toLocaleString('fr-FR')

export default function TableauDeBordAdmin() {
  const [stats, setStats] = useState(null)
  const [erreur, setErreur] = useState(false)

  useEffect(() => {
    let actif = true
    obtenirStatistiques()
      .then((s) => actif && setStats(s))
      .catch(() => actif && setErreur(true))
    return () => {
      actif = false
    }
  }, [])

  if (erreur) return <p>Impossible de charger les statistiques.</p>
  if (!stats) return <Spinner />

  const parRole = stats.par_role || {}
  const parStatut = stats.par_statut || {}

  return (
    <div className="tdb">
      <div className="tdb-entete">
        <div>
          <h1>Tableau de bord</h1>
          <p>Supervision de la plateforme</p>
        </div>
      </div>

      <section className="kpi-grille">
        <div className="kpi">
          <div className="kpi-libelle">Utilisateurs inscrits</div>
          <div className="kpi-valeur">{nombre(stats.total_utilisateurs)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-libelle">Nouveaux (30 jours)</div>
          <div className="kpi-valeur">{nombre(stats.nouveaux_30_jours)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-libelle">Comptes en attente</div>
          <div className="kpi-valeur">{nombre(parStatut.en_attente)}</div>
          <div className="kpi-detail">à valider</div>
        </div>
        <div className="kpi">
          <div className="kpi-libelle">Producteurs</div>
          <div className="kpi-valeur">{nombre(parRole.producteur)}</div>
          <div className="kpi-detail">{nombre(parRole.acheteur)} acheteur(s)</div>
        </div>
      </section>

      <div className="tdb-colonnes">
        <section className="carte-app">
          <div className="carte-app-tete"><h2>Gestion de la plateforme</h2></div>
          <ul className="liste-simple">
            <li>
              <Link to="/administration/utilisateurs"><strong>Utilisateurs</strong></Link>
              <span className="discret">Consulter, valider, suspendre ou supprimer un compte</span>
            </li>
            <li>
              <Link to="/administration/annonces"><strong>Modération des annonces</strong></Link>
              <span className="discret">Masquer ou supprimer une annonce du marché</span>
            </li>
            <li>
              <Link to="/administration/statistiques"><strong>Statistiques</strong></Link>
              <span className="discret">Répartition des comptes par rôle et par statut</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}
