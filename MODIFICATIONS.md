# Modifications du design (novembre 2026)

## Frontend
- Menu latéral (sidebar) pour l'espace connecté : `components/layout/Sidebar.jsx`, `Layout.jsx`
- Nouveau tableau de bord avec données réelles : `pages/TableauDeBord.jsx`
- Nouveau style sobre : `src/styles-app.css` (importé dans `main.jsx`)
- Cultures, Élevage : cartes remplacées par des tableaux
- Marché, Alertes, Accueil, Connexion, Inscription : style allégé, textes réécrits
- Emojis retirés, textes raccourcis, `jour(s)` corrigé

## Backend
- `alertes/services.py` : dates en français, plus d'alertes en double

## Lancer
- Backend : `cd backend && pip install -r requirements.txt && python manage.py runserver`
- Frontend : `cd frontend && npm install && npm run dev`
- Copier `.env.example` en `.env` dans `backend/` et `frontend/` si besoin
