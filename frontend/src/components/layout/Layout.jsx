import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { alertes } from '../../api/modulesService'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

function ScrollEnHaut() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Espace connecté : menu latéral + contenu. */
function LayoutConnecte() {
  const { utilisateur, deconnexion } = useAuth()
  const [menuOuvert, setMenuOuvert] = useState(false)
  const [nonLues, setNonLues] = useState(0)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    let actif = true
    alertes
      .lister()
      .then((liste) => actif && setNonLues(liste.filter((a) => !a.lue).length))
      .catch(() => actif && setNonLues(0))
    return () => {
      actif = false
    }
  }, [pathname])

  function sortir() {
    deconnexion()
    setMenuOuvert(false)
    navigate('/')
  }

  return (
    <div className="app-connecte">
      <ScrollEnHaut />
      <header className="app-topbar">
        <button
          type="button"
          className="app-burger"
          aria-label="Ouvrir le menu"
          aria-expanded={menuOuvert}
          onClick={() => setMenuOuvert((o) => !o)}
        >
          <span />
          <span />
          <span />
        </button>
        <Link to="/tableau-de-bord" className="app-topbar-titre">SmartAgroTech</Link>
      </header>
      <Sidebar
        role={utilisateur?.role}
        utilisateur={utilisateur}
        alertesNonLues={nonLues}
        ouverte={menuOuvert}
        onNavigate={() => setMenuOuvert(false)}
        onDeconnexion={sortir}
      />
      {menuOuvert && <div className="app-voile" onClick={() => setMenuOuvert(false)} aria-hidden="true" />}
      <main className="app-contenu">
        <div className="app-contenu-interne">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

/** Site public : barre du haut + pied de page. */
function LayoutPublic() {
  return (
    <div className="app-shell">
      <ScrollEnHaut />
      <Navbar />
      <main className="contenu">
        <Outlet />
      </main>
      <footer className="pied-de-page">
        <div className="pied-de-page-interne">
          <div>
            <div className="pied-marque">Smart AgroTech Sénégal</div>
            <p className="pied-texte">
              Suivi des cultures, de l’élevage et des ventes pour les agriculteurs et éleveurs du Sénégal.
            </p>
          </div>
          <div className="pied-colonne">
            <h4>Modules</h4>
            <Link to="/cultures">Cultures</Link>
            <Link to="/elevage">Élevage</Link>
            <Link to="/alertes">Alertes météo</Link>
            <Link to="/marche">Marché</Link>
          </div>
          <div className="pied-colonne">
            <h4>Mon compte</h4>
            <Link to="/connexion">Connexion</Link>
            <Link to="/inscription">Créer un compte</Link>
          </div>
        </div>
        <div className="pied-bas">© 2026 Smart AgroTech Sénégal</div>
      </footer>
    </div>
  )
}

export default function Layout() {
  const { estConnecte } = useAuth()
  return estConnecte ? <LayoutConnecte /> : <LayoutPublic />
}
