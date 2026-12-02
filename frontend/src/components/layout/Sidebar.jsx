import { NavLink } from 'react-router-dom'

const ICONES = {
  tableau: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  cultures: 'M12 21v-9M12 12c0-4 3-7 7-7 0 4-3 7-7 7zM12 14c0-3-2-5-6-5 0 3 2 5 6 5z',
  elevage: 'M4 8l3-3h10l3 3v6a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM9 12h.01M15 12h.01',
  alertes: 'M6 9a6 6 0 0 1 12 0c0 6 3 7 3 7H3s3-1 3-7zM10 20a2 2 0 0 0 4 0',
  marche: 'M3 9l2-5h14l2 5M4 9v11h16V9M9 20v-6h6v6',
  admin: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  profil: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  sortie: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  fleche: 'M5 12h14M13 5l7 7-7 7',
  email: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 6l8 6 8-6',
  cadenas: 'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v9H5zM12 15v2',
  oeil: 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  oeilBarre: 'M3 3l18 18M10.6 10.6a3 3 0 0 0 4.24 4.24M9.88 5.09A10.94 10.94 0 0 1 12 5c7 0 11 7 11 7a13.2 13.2 0 0 1-3.17 3.88M6.1 6.1C3.73 7.73 2 10 1 12c0 0 1.64 2.88 4.6 4.7',
  coche: 'M5 13l4 4L19 7',
  telephone: 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1.1-.2c1.2.5 2.5.8 3.9.8a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.4.3 2.7.8 3.9a1 1 0 0 1-.2 1.1z',
}

export function Icone({ nom, taille = 18 }) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONES[nom]} />
    </svg>
  )
}

function initiales(utilisateur) {
  if (!utilisateur) return '?'
  const p = utilisateur.prenom?.charAt(0) || ''
  const n = utilisateur.nom?.charAt(0) || ''
  return (p + n).toUpperCase() || '?'
}

export default function Sidebar({ role, utilisateur, alertesNonLues = 0, onNavigate, onDeconnexion, ouverte }) {
  const lien = ({ isActive }) => (isActive ? 'side-lien actif' : 'side-lien')

  const liens =
    role === 'admin'
      ? [
          ['/tableau-de-bord', 'tableau', 'Tableau de bord'],
          ['/administration/utilisateurs', 'profil', 'Utilisateurs'],
          ['/administration/annonces', 'marche', 'Modération des annonces'],
          ['/administration/statistiques', 'admin', 'Statistiques'],
        ]
      : role === 'acheteur'
      ? [
          ['/tableau-de-bord', 'tableau', 'Tableau de bord'],
          ['/marche', 'marche', 'Marché'],
          ['/alertes', 'alertes', 'Alertes'],
        ]
      : [
          ['/tableau-de-bord', 'tableau', 'Tableau de bord'],
          ['/cultures', 'cultures', 'Cultures'],
          ['/elevage', 'elevage', 'Élevage'],
          ['/alertes', 'alertes', 'Alertes'],
          ['/marche', 'marche', 'Marché'],
        ]

  return (
    <aside className={`sidebar ${ouverte ? 'ouverte' : ''}`} aria-label="Navigation principale">
      <NavLink to="/" className="side-marque" onClick={onNavigate}>
        <span className="side-logo" aria-hidden="true">S</span>
        SmartAgroTech
      </NavLink>

      <nav className="side-nav">
        <span className="side-groupe-label">Menu</span>
        {liens.map(([chemin, icone, texte]) => (
          <NavLink key={chemin} to={chemin} className={lien} onClick={onNavigate}>
            <Icone nom={icone} />
            {texte}
            {icone === 'alertes' && alertesNonLues > 0 && (
              <span className="side-badge">{alertesNonLues}</span>
            )}
          </NavLink>
        ))}

        <span className="side-groupe-label">Général</span>
        <NavLink to="/profil" className={lien} onClick={onNavigate}>
          <Icone nom="profil" />
          Mon profil
        </NavLink>
        <button type="button" className="side-lien" onClick={onDeconnexion}>
          <Icone nom="sortie" />
          Déconnexion
        </button>
      </nav>

      <div className="side-bas">
        <div className="side-user">
          <span className="side-user-avatar" aria-hidden="true">{initiales(utilisateur)}</span>
          <div className="side-user-info">
            <span className="side-user-nom">
              {utilisateur?.prenom ? `${utilisateur.prenom} ${utilisateur.nom || ''}`.trim() : 'Mon compte'}
            </span>
            <span className="side-user-role">{role || 'utilisateur'}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
