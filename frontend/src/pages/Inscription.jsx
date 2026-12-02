import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Icone } from '../components/layout/Sidebar'
import Message from '../components/common/Message'
import Spinner from '../components/common/Spinner'

function messageErreur(error) {
  const data = error?.response?.data
  if (!data) return 'L\'inscription a échoué – c\'est frustrant, on réessaie ensemble. Vérifiez les champs et réessayez.'
  if (data.detail) return data.detail
  if (typeof data === 'object') {
    const premier = Object.values(data).flat().find(Boolean)
    if (premier) return String(premier)
  }
  return 'Identifiants incorrects – c\'est arrive à tout le monde, réessayez-vous aussi.'
}

const roles = [
  { valeur: 'producteur', icone: 'cultures', titre: 'Agriculteur / Éleveur', texte: 'Je cultive, j’élève et je veux vendre mes produits.' },
  { valeur: 'acheteur', icone: 'marche', titre: 'Acheteur', texte: 'Je cherche des produits locaux auprès des producteurs.' },
]

const avantages = [
  'Créez votre compte gratuitement, sans engagement',
  'Enregistrez votre première parcelle en 2 minutes',
  'Recevez vos alertes météo dès aujourd’hui',
]

export default function Inscription() {
  const { inscription } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formulaire, setFormulaire] = useState({
    email: '',
    nom: '',
    prenom: '',
    telephone: '',
    password: '',
    password_confirm: '',
    role: 'producteur',
  })
  const [motDePasseVisible, setMotDePasseVisible] = useState(false)
  const [confirmationVisible, setConfirmationVisible] = useState(false)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const destination = location.state?.from?.pathname || '/tableau-de-bord'

  function handleChange(champ) {
    return (evenement) => {
      setFormulaire((precedent) => ({ ...precedent, [champ]: evenement.target.value }))
    }
  }

  async function handleSubmit(evenement) {
    evenement.preventDefault()
    setErreur('')
    setEnvoi(true)
    try {
      await inscription({
        email: formulaire.email,
        nom: formulaire.nom,
        prenom: formulaire.prenom,
        telephone: formulaire.telephone,
        password: formulaire.password,
        password_confirm: formulaire.password_confirm,
        role: formulaire.role,
      })
      navigate(destination, { replace: true, state: { message: 'Compte créé avec succès. Vous pouvez maintenant vous connecter.' } })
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
            <p className="auth-panneau-texte">Créez votre compte pour suivre vos cultures, votre élevage et vos ventes.</p>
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
          <div className="auth-carte auth-carte-large">
            <Link to="/" className="auth-retour">
              <Icone nom="fleche" taille={15} /> Retour à l’accueil
            </Link>

            <div className="auth-entete">
              <h1>Créer un compte</h1>
              <p>Rejoignez SmartAgroTech en quelques minutes.</p>
            </div>

            {erreur && <Message type="erreur">{erreur}</Message>}

            <form onSubmit={handleSubmit} className="formulaire" noValidate>
              <div className="champ champ-plein">
                <label>Vous êtes</label>
                <div className="role-grille">
                  {roles.map((r) => (
                    <button
                      key={r.valeur}
                      type="button"
                      className={`role-carte ${formulaire.role === r.valeur ? 'actif' : ''}`}
                      onClick={() => setFormulaire((p) => ({ ...p, role: r.valeur }))}
                    >
                      <span className="role-carte-icone"><Icone nom={r.icone} taille={18} /></span>
                      <span className="role-carte-titre">{r.titre}</span>
                      <span className="role-carte-texte">{r.texte}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="formulaire-grille">
                <div className="champ champ-plein">
                  <label htmlFor="email">Adresse e-mail</label>
                  <div className="champ-avec-icone">
                    <Icone nom="email" taille={17} />
                    <input
                      id="email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      value={formulaire.email}
                      onChange={handleChange('email')}
                      placeholder="exemple@domaine.sn"
                    />
                  </div>
                </div>

                <div className="champ">
                  <label htmlFor="prenom">Prénom</label>
                  <input
                    id="prenom"
                    type="text"
                    name="prenom"
                    required
                    value={formulaire.prenom}
                    onChange={handleChange('prenom')}
                    placeholder="Prénom"
                  />
                </div>

                <div className="champ">
                  <label htmlFor="nom">Nom</label>
                  <input
                    id="nom"
                    type="text"
                    name="nom"
                    required
                    value={formulaire.nom}
                    onChange={handleChange('nom')}
                    placeholder="Nom de famille"
                  />
                </div>

                <div className="champ champ-plein">
                  <label htmlFor="telephone">Téléphone</label>
                  <div className="champ-avec-icone">
                    <Icone nom="telephone" taille={17} />
                    <input
                      id="telephone"
                      type="tel"
                      name="telephone"
                      value={formulaire.telephone}
                      onChange={handleChange('telephone')}
                      placeholder="+221 77 123 4567"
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
                      autoComplete="new-password"
                      required
                      value={formulaire.password}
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

                <div className="champ">
                  <label htmlFor="password_confirm">Confirmer</label>
                  <div className="champ-avec-icone">
                    <Icone nom="cadenas" taille={17} />
                    <input
                      id="password_confirm"
                      type={confirmationVisible ? 'text' : 'password'}
                      name="password_confirm"
                      autoComplete="new-password"
                      required
                      value={formulaire.password_confirm}
                      onChange={handleChange('password_confirm')}
                      placeholder="Retapez le mot de passe"
                    />
                    <button
                      type="button"
                      className="champ-bouton-oeil"
                      onClick={() => setConfirmationVisible((v) => !v)}
                      aria-label={confirmationVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    >
                      <Icone nom={confirmationVisible ? 'oeilBarre' : 'oeil'} taille={17} />
                    </button>
                  </div>
                </div>
              </div>

              <button type="submit" className="btn btn-primaire btn-plein btn-grand" disabled={envoi}>
                {envoi ? <Spinner /> : 'Créer mon compte'}
              </button>
            </form>

            <p className="auth-pied">
              Vous avez déjà un compte ? <Link to="/connexion">Se connecter</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
