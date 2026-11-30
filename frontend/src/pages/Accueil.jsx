import { Link } from 'react-router-dom'

const modules = [
  { numero: '01', titre: 'Cultures', texte: 'Parcelles, dates de semis et de récolte, rendements.', lien: '/cultures' },
  { numero: '02', titre: 'Élevage', texte: 'Fiches des animaux, vaccins, soins et pesées.', lien: '/elevage' },
  { numero: '03', titre: 'Alertes météo', texte: 'Prévisions de votre zone et alertes avant les risques.', lien: '/alertes' },
  { numero: '04', titre: 'Marché', texte: 'Annonces et contact direct avec les acheteurs.', lien: '/marche' },
]

const publics = [
  { titre: 'Agriculteurs et éleveurs', texte: 'Suivez vos parcelles et votre troupeau, anticipez la météo et vendez vos produits.' },
  { titre: 'Acheteurs', texte: 'Trouvez des produits locaux et contactez directement les producteurs.' },
  { titre: 'Structures d’appui', texte: 'ONG et services techniques : supervisez les activités et accompagnez les producteurs.' },
]

export default function Accueil() {
  return (
    <div className="av">
      <section className="av-hero">
        <div>
          <p className="av-sur-titre">Agriculture et élevage au Sénégal</p>
          <h1>Suivez vos cultures, votre élevage et vos ventes au même endroit.</h1>
          <p className="av-intro">
            Une application pour enregistrer vos parcelles, suivre vos animaux, consulter la météo
            de votre zone et vendre vos produits.
          </p>
          <div className="av-actions">
            <Link to="/inscription" className="btn btn-primaire btn-grand">Créer un compte gratuit</Link>
            <Link to="/connexion" className="btn btn-secondaire btn-grand">Se connecter</Link>
          </div>
        </div>

        <div className="av-apercu" aria-hidden="true">
          <div className="av-apercu-carte">
            <span className="av-petit">Récolte à venir</span>
            <strong>Maïs · Champ de Thiès</strong>
            <span className="av-petit">28 novembre 2026</span>
          </div>
          <div className="av-apercu-duo">
            <div className="av-apercu-carte">
              <span className="av-petit">Surface en culture</span>
              <strong className="av-grand-chiffre">15 ha</strong>
            </div>
            <div className="av-apercu-carte">
              <span className="av-petit">Animaux suivis</span>
              <strong className="av-grand-chiffre">48</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="av-section">
        <h2>Quatre modules, une seule application</h2>
        <div className="av-grille">
          {modules.map((m) => (
            <Link key={m.titre} to={m.lien} className="av-carte">
              <span className="av-numero">{m.numero}</span>
              <h3>{m.titre}</h3>
              <p>{m.texte}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="av-section">
        <h2>Pour qui ?</h2>
        <div className="av-grille av-grille-3">
          {publics.map((p) => (
            <div key={p.titre} className="av-carte av-carte-statique">
              <h3>{p.titre}</h3>
              <p>{p.texte}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="av-cta">
        <h2>Commencez dès aujourd’hui</h2>
        <p>Créez votre compte et enregistrez votre première parcelle en quelques minutes.</p>
        <Link to="/inscription" className="btn btn-primaire btn-grand">Créer un compte</Link>
      </section>
    </div>
  )
}
