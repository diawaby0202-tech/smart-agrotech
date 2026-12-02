import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Icone } from '../components/layout/Sidebar'
import Message from '../components/common/Message'
import Spinner from '../components/common/Spinner'

/** Transforme une erreur de l'API en message lisible. */
function messageErreur(error) {
  const data = error?.response?.data
  if (!error?.response) return 'Connexion impossible. Vérifiez votre connexion au serveur.'
  if (data?.detail) return String(data.detail)
  if (data && typeof data === 'object') {
    const premier = Object.values(data).flat().find(Boolean)
    if (premier) return String(premier)
  }
  return 'Identifiants invalides.'
}

const avantages = [
  'Vos parcelles et votre troupeau suivis au même endroit',
  'Des alertes météo adaptées à votre zone',
  'Un accès direct aux acheteurs de votre région',
]

export default function Connexion() {
  const { connexion } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [identifiants, setIdentifiants] = useState({ email: '', password: '' })
  const [motDePasseVisible, setMotDePasseVisible] = useState(false)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const destination = location.state?.from?.pathname || '/tableau-de-bord'

  function handleChange(champ) {
    return (evenement) => {
      setIdentifiants((precedent) => ({ ...precedent, [champ]: evenement.target.value }))
    }
  }

  async function handleSubmit(evenement) {
    evenement.preventDefault()
    setErreur('')
    setEnvoi(true)
    try {
      await connexion(identifiants)
      navigate(destination, { replace: true })
    } catch (error) {
      setErreur(messageErreur(error))
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <div className="page-auth">
      <div className="auth-container">
        <div className="auth-panneau">
          <div className="auth-panneau-motif" aria-hidden="true" />
          <div className="auth-panneau-haut">
            <Link to="/" className="auth-panneau-marque">
              <span className="auth-panneau-logo">S</span>
              SmartAgroTech
            </Link>
          </div>

          <div className="auth-panneau-milieu">
            <p className="auth-panneau-texte">Retrouvez vos parcelles, votre troupeau et vos annonces en un instant.</p>
            <ul className="auth-panneau-liste">
              {avantages.map((a) => (
                <li key={a}>
                  <Icone nom="coche" taille={16} />
                  {a}
                </li>
              ))}
            </ul>
          </div>

          <span className="auth-panneau-pied">© 2026 Smart AgroTech Sénégal</span>
        </div>

        <div className="auth-formulaire-zone">
          <div className="auth-carte">
            <Link to="/" className="auth-retour">
              <Icone nom="fleche" taille={15} /> Retour à l’accueil
            </Link>

            <div className="auth-entete">
              <h1>Connexion</h1>
              <p>Accédez à votre espace SmartAgroTech.</p>
            </div>

            {location.state?.message && <Message type="succes">{location.state.message}</Message>}
            {erreur && <Message type="erreur">{erreur}</Message>}

            <form onSubmit={handleSubmit} className="formulaire" noValidate>
              <div className="champ">
                <label htmlFor="email">Adresse e-mail</label>
                <div className="champ-avec-icone">
                  <Icone nom="email" taille={17} />
                  <input
                    id="email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={identifiants.email}
                    onChange={handleChange('email')}
                    placeholder="exemple@domaine.sn"
                  />
                </div>
              </div>

              <div className="champ">
                <label htmlFor="password">Mot de passe</label>
                <div className="champ-avec-icone">
                  <Icone nom="cadenas" taille={17} />
                  <input
                    id="password"
                    type={motDePasseVisible ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    required
                    value={identifiants.password}
                    onChange={handleChange('password')}
                    placeholder="Votre mot de passe"
                  />
                  <button
                    type="button"
                    className="champ-bouton-oeil"
                    onClick={() => setMotDePasseVisible((v) => !v)}
                    aria-label={motDePasseVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    <Icone nom={motDePasseVisible ? 'oeilBarre' : 'oeil'} taille={17} />
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-primaire btn-plein btn-grand" disabled={envoi}>
                {envoi ? <Spinner /> : 'Se connecter'}
              </button>
            </form>

            <p className="auth-pied">
              Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
