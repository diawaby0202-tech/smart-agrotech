"""Météo (Open-Meteo, sans clé API) et génération d'alertes (RF-13, RF-14, RF-12)."""
import json
from collections import defaultdict
from datetime import date, timedelta
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from django.conf import settings
from django.db.models import Q
from django.utils import timezone

from .models import Alerte

URL_GEOCODAGE = 'https://geocoding-api.open-meteo.com/v1/search'
URL_PREVISIONS = 'https://api.open-meteo.com/v1/forecast'

# Codes météo WMO -> description en français
CODES_METEO = {
    0: 'ciel dégagé', 1: 'ciel dégagé', 2: 'partiellement nuageux', 3: 'nuageux',
    45: 'brouillard', 48: 'brouillard',
    51: 'bruine', 53: 'bruine', 55: 'bruine', 56: 'bruine', 57: 'bruine',
    61: 'pluie', 63: 'pluie', 65: 'forte pluie', 66: 'pluie', 67: 'forte pluie',
    71: 'neige', 73: 'neige', 75: 'neige', 77: 'neige',
    80: 'averses', 81: 'averses', 82: 'fortes averses',
    85: 'averses', 86: 'averses',
    95: 'orage', 96: 'orage', 99: 'orage',
}

SEUIL_PLUIE_MM = 20       # pluie cumulée sur la journée
SEUIL_CHALEUR_ATTENTION = 37
SEUIL_CHALEUR_DANGER = 40
SEUIL_VENT_MS = 15        # ~54 km/h
JOURS_RAPPEL_RECOLTE = 7  # rappel de récolte
JOURS_RAPPEL_SEMIS = 3    # rappel de semis


class MeteoIndisponible(Exception):
    pass


def _appel_json(url, params):
    """Appelle une API et renvoie le JSON, avec des erreurs lisibles."""
    try:
        with urlopen(f'{url}?{urlencode(params)}', timeout=10) as r:
            return json.loads(r.read().decode())
    except HTTPError as e:
        raise MeteoIndisponible(f'Le service météo a refusé la demande (code {e.code}).')
    except (URLError, ValueError, OSError):
        raise MeteoIndisponible('Service météo injoignable. Vérifiez votre connexion internet.')


def get_forecast(ville):
    """Prévisions sur 5 jours via Open-Meteo (gratuit, aucune clé nécessaire)."""
    lieu = _appel_json(URL_GEOCODAGE, {
        'name': ville, 'count': 1, 'language': 'fr', 'country_code': 'SN', 'format': 'json',
    })
    resultats = lieu.get('results') or []
    if not resultats:
        raise MeteoIndisponible(f'Ville introuvable : {ville}.')
    return _appel_json(URL_PREVISIONS, {
        'latitude': resultats[0]['latitude'],
        'longitude': resultats[0]['longitude'],
        'daily': 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max',
        'wind_speed_unit': 'ms',
        'timezone': 'Africa/Dakar',
        'forecast_days': 5,
    })


def _resumer_open_meteo(daily):
    """Convertit la réponse Open-Meteo en résumé par jour."""
    resume = []
    for i, jour in enumerate(daily.get('time', [])):
        def val(cle, defaut=0.0):
            v = (daily.get(cle) or [])[i] if i < len(daily.get(cle) or []) else None
            return defaut if v is None else v
        resume.append({
            'date': jour,
            'temp_min': round(val('temperature_2m_min'), 1),
            'temp_max': round(val('temperature_2m_max'), 1),
            'pluie_mm': round(val('precipitation_sum'), 1),
            'vent_max_ms': round(val('wind_speed_10m_max'), 1),
            'description': CODES_METEO.get(int(val('weather_code', 0)), ''),
        })
    return resume


def resumer_par_jour(data):
    """Résumé par jour (Open-Meteo ; l'ancien format 3 h est aussi accepté)."""
    if 'daily' in data:
        return _resumer_open_meteo(data['daily'])
    jours = defaultdict(lambda: {'temps': [], 'pluie': 0.0, 'vent': 0.0, 'descriptions': []})
    for p in data.get('list', []):
        jour = p['dt_txt'][:10]
        j = jours[jour]
        j['temps'].append(p['main']['temp'])
        j['pluie'] += p.get('rain', {}).get('3h', 0.0)
        j['vent'] = max(j['vent'], p.get('wind', {}).get('speed', 0.0))
        if p.get('weather'):
            j['descriptions'].append(p['weather'][0]['description'])
    resume = []
    for jour in sorted(jours):
        j = jours[jour]
        desc = max(set(j['descriptions']), key=j['descriptions'].count) if j['descriptions'] else ''
        resume.append({
            'date': jour,
            'temp_min': round(min(j['temps']), 1),
            'temp_max': round(max(j['temps']), 1),
            'pluie_mm': round(j['pluie'], 1),
            'vent_max_ms': round(j['vent'], 1),
            'description': desc,
        })
    return resume


def detecter_risques(resume):
    """Renvoie une liste de risques (niveau, titre, message) à partir du résumé."""
    risques = []
    for j in resume:
        d = _date_fr(date.fromisoformat(j['date'][:10]))
        if j['pluie_mm'] >= SEUIL_PLUIE_MM:
            risques.append(('danger', f'Fortes pluies le {d}',
                            f"{j['pluie_mm']} mm de pluie prévus. Risque d'inondation des parcelles."))
        if j['temp_max'] >= SEUIL_CHALEUR_DANGER:
            risques.append(('danger', f'Chaleur extrême le {d}',
                            f"Jusqu'à {j['temp_max']} °C. Protégez cultures et animaux, arrosez tôt."))
        elif j['temp_max'] >= SEUIL_CHALEUR_ATTENTION:
            risques.append(('attention', f'Forte chaleur le {d}',
                            f"Jusqu'à {j['temp_max']} °C prévus."))
        if j['vent_max_ms'] >= SEUIL_VENT_MS:
            risques.append(('attention', f'Vent fort le {d}',
                            f"Rafales jusqu'à {round(j['vent_max_ms'] * 3.6)} km/h."))
    return risques


MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
        'août', 'septembre', 'octobre', 'novembre', 'décembre']


def _date_fr(d):
    """28 novembre 2026 (sans dépendre de la locale du serveur)."""
    return f'{d.day} {MOIS[d.month - 1]} {d.year}'


def _jours(n):
    return f'{n} jour' + ('s' if n > 1 else '')


def _creer_si_absente(user, type_, niveau, titre, message, zone=''):
    """Évite les doublons : même titre déjà créé aujourd'hui ou encore non lu."""
    aujourd_hui = timezone.localdate()
    existe = Alerte.objects.filter(utilisateur=user, titre=titre).filter(
        Q(date_creation__date=aujourd_hui) | Q(lue=False)
    ).exists()
    if existe:
        return None
    return Alerte.objects.create(
        utilisateur=user, type=type_, niveau=niveau, titre=titre, message=message, zone=zone
    )


def _rappels_cultures(user):
    """Rappels liés aux étapes de la culture (RF-09). Renvoie le nb d'alertes créées."""
    from cultures.models import Parcelle

    today = timezone.localdate()
    crees = 0
    parcelles = Parcelle.objects.filter(proprietaire=user).exclude(statut='recoltee')
    for p in parcelles:
        if p.date_recolte_prevue:
            reste = (p.date_recolte_prevue - today).days
            if reste < 0:
                alerte = ('attention', f'Récolte en retard : {p.nom}',
                          f'La récolte de {p.culture} était prévue le {_date_fr(p.date_recolte_prevue)}.')
            elif reste <= JOURS_RAPPEL_RECOLTE:
                alerte = ('info', f'Récolte proche : {p.nom}',
                          f'Récolte de {p.culture} prévue le {_date_fr(p.date_recolte_prevue)}'
                          + (" (aujourd'hui)." if reste == 0 else f' (dans {_jours(reste)}).'))
            else:
                alerte = None
            if alerte and _creer_si_absente(user, 'culture', *alerte, zone=p.localisation):
                crees += 1
        if p.statut == 'preparation' and p.date_semis:
            reste = (p.date_semis - today).days
            if 0 <= reste <= JOURS_RAPPEL_SEMIS:
                if _creer_si_absente(
                    user, 'culture', 'info', f'Semis à prévoir : {p.nom}',
                    f'Semis de {p.culture} prévu le {_date_fr(p.date_semis)}.', p.localisation,
                ):
                    crees += 1
    return crees


def generer_alertes(user, jours_vaccination=7):
    """Crée les alertes météo (par zone de parcelle) et vaccination. Renvoie le nb créé."""
    from cultures.models import Parcelle
    from elevage.models import SuiviSanitaire

    crees = 0
    zones = set(
        Parcelle.objects.filter(proprietaire=user).exclude(localisation='')
        .values_list('localisation', flat=True)
    )
    for zone in zones:
        try:
            resume = resumer_par_jour(get_forecast(zone))
        except MeteoIndisponible:
            continue
        for niveau, titre, message in detecter_risques(resume):
            if _creer_si_absente(user, 'meteo', niveau, f'{titre} ({zone})', message, zone):
                crees += 1

    crees += _rappels_cultures(user)

    today = timezone.localdate()
    suivis = SuiviSanitaire.objects.filter(
        animal__proprietaire=user,
        prochaine_echeance__gte=today,
        prochaine_echeance__lte=today + timedelta(days=jours_vaccination),
    ).select_related('animal')
    for s in suivis:
        titre = f'{s.get_type_display()} à prévoir le {_date_fr(s.prochaine_echeance)}'
        msg = f'{s.animal} : échéance de {s.get_type_display().lower()} le {_date_fr(s.prochaine_echeance)}.'
        niveau = 'attention' if (s.prochaine_echeance - today).days <= 2 else 'info'
        if _creer_si_absente(user, 'vaccination', niveau, f'{titre} - {s.animal}', msg):
            crees += 1
    return crees
