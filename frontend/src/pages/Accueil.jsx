import { Link } from 'react-router-dom'
import { Icone } from '../components/layout/Sidebar'

const modules = [
  { numero: '01', titre: 'Cultures', texte: 'Parcelles, dates de semis et de récolte, rendements.', lien: '/cultures', icone: 'cultures', couleur: 'vert' },
  { numero: '02', titre: 'Élevage', texte: 'Fiches des animaux, vaccins, soins et pesées.', lien: '/elevage', icone: 'elevage', couleur: 'or' },
  { numero: '03', titre: 'Alertes météo', texte: 'Prévisions de votre zone et alertes avant les risques.', lien: '/alertes', icone: 'alertes', couleur: 'ciel' },
  { numero: '04', titre: 'Marché', texte: 'Annonces et contact direct avec les acheteurs.', lien: '/marche', icone: 'marche', couleur: 'encre' },
]

const etapes = [
  { numero: '1', titre: 'Enregistrez', texte: 'Vos parcelles, votre troupeau et vos annonces en quelques minutes, même hors ligne.' },
  { numero: '2', titre: 'Anticipez', texte: 'Recevez les alertes météo de votre zone et les rappels de soins au bon moment.' },
  { numero: '3', titre: 'Vendez', texte: 'Publiez vos récoltes sur le marché et échangez directement avec les acheteurs.' },
]

const publics = [
  { titre: 'Agriculteurs et éleveurs', texte: 'Suivez vos parcelles et votre troupeau, anticipez la météo et vendez vos produits.', icone: 'cultures' },
  { titre: 'Acheteurs', texte: 'Trouvez des produits locaux et contactez directement les producteurs.', icone: 'marche' },
  { titre: 'Structures d’appui', texte: 'ONG et services techniques : supervisez les activités et accompagnez les producteurs.', icone: 'admin' },
]

export default function Accueil() {
  return (
    <div className="av3">
      <section className="av3-hero">
        <div className="av3-hero-texte">
          <span className="av3-badge">Agriculture et élevage au Sénégal</span>
          <h1>La gestion de votre exploitation, enfin simple.</h1>
          <p className="av3-intro">
            Parcelles, troupeau, météo et ventes : une seule application pour tout suivre,
            pensée pour fonctionner même avec une connexion limitée.
          </p>
          <div className="av3-actions">
            <Link to="/inscription" className="btn btn-primaire btn-grand btn-pilule">Créer un compte gratuit</Link>
            <Link to="/connexion" className="av3-lien-connexion">
              Se connecter <Icone nom="fleche" taille={16} />
            </Link>
          </div>
          <ul className="av3-tags">
            <li>Cultures</li>
            <li>Élevage</li>
            <li>Alertes météo</li>
            <li>Marché</li>
          </ul>
        </div>

        <div className="av3-hero-visuel" aria-hidden="true">
          <div className="av3-mock">
            <div className="av3-mock-barre">
              <span /><span /><span />
            </div>
            <div className="av3-mock-corps">
              <div className="av3-mock-side">
                <span className="av3-mock-logo">S</span>
                <span className="av3-mock-ligne actif" />
                <span className="av3-mock-ligne" />
                <span className="av3-mock-ligne" />
                <span className="av3-mock-ligne" />
              </div>
              <div className="av3-mock-main">
                <div className="av3-mock-cartes">
                  <div className="av3-mock-carte av3-mock-carte-sombre">
                    <span>Prochaine récolte</span>
                    <strong>Maïs · 5 j</strong>
                  </div>
                  <div className="av3-mock-carte">
                    <span>Surface</span>
                    <strong>8,6 ha</strong>
                  </div>
                  <div className="av3-mock-carte">
                    <span>Animaux</span>
                    <strong>25</strong>
                  </div>
                </div>
                <div className="av3-mock-bas">
                  <div className="av3-mock-donut" />
                  <div className="av3-mock-liste">
                    <span className="av3-mock-item" />
                    <span className="av3-mock-item" />
                    <span className="av3-mock-item" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="av3-stats">
        <div>
          <strong>4</strong>
          <span>modules réunis dans une seule application</span>
        </div>
        <div>
          <strong>100 %</strong>
          <span>pensé pour les réalités du terrain sénégalais</span>
        </div>
        <div>
          <strong>0 FCFA</strong>
          <span>pour créer votre compte et démarrer</span>
        </div>
      </section>

      <section className="av3-section">
        <p className="av3-eyebrow">Comment ça marche</p>
        <h2>Trois étapes pour reprendre le contrôle</h2>
        <div className="av3-etapes">
          {etapes.map((e) => (
            <div key={e.numero} className="av3-etape">
              <span className="av3-etape-numero">{e.numero}</span>
              <h3>{e.titre}</h3>
              <p>{e.texte}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="av3-section">
        <p className="av3-eyebrow">Fonctionnalités</p>
        <h2>Quatre modules, une seule application</h2>
        <div className="av3-modules">
          {modules.map((m) => (
            <Link key={m.titre} to={m.lien} className={`av3-module av3-module-${m.couleur}`}>
              <span className="av3-module-icone"><Icone nom={m.icone} taille={22} /></span>
              <h3>{m.titre}</h3>
              <p>{m.texte}</p>
              <span className="av3-module-fleche"><Icone nom="fleche" taille={16} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="av3-section av3-section-sombre">
        <p className="av3-eyebrow av3-eyebrow-clair">Pour qui ?</p>
        <h2>Conçu pour tous les acteurs du secteur</h2>
        <div className="av3-personas">
          {publics.map((p) => (
            <div key={p.titre} className="av3-persona">
              <span className="av3-persona-icone"><Icone nom={p.icone} taille={20} /></span>
              <h3>{p.titre}</h3>
              <p>{p.texte}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="av3-cta">
        <h2>Commencez dès aujourd’hui</h2>
        <p>Créez votre compte et enregistrez votre première parcelle en quelques minutes.</p>
        <Link to="/inscription" className="btn btn-grand btn-pilule av3-cta-btn">Créer un compte gratuit</Link>
      </section>
    </div>
  )
}
