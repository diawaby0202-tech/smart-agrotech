from datetime import date, timedelta

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Parcelle

User = get_user_model()


def creer(email):
    return User.objects.create_user(email=email, password='Passw0rd!x', nom='N', prenom='P')


class ParcelleTests(APITestCase):
    def setUp(self):
        self.u1 = creer('a@x.com')
        self.u2 = creer('b@x.com')
        self.url = '/api/parcelles/'
        self.data = {'nom': 'Champ 1', 'culture': 'Mil', 'superficie': '2.5'}

    def test_auth_requise(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_creation_assigne_proprietaire(self):
        self.client.force_authenticate(self.u1)
        r = self.client.post(self.url, self.data)
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Parcelle.objects.get().proprietaire, self.u1)

    def test_isolation_entre_utilisateurs(self):
        Parcelle.objects.create(proprietaire=self.u1, nom='x', culture='y', superficie=1)
        self.client.force_authenticate(self.u2)
        self.assertEqual(len(self.client.get(self.url).json()), 0)
        p = Parcelle.objects.get()
        self.assertEqual(self.client.get(f'{self.url}{p.id}/').status_code, 404)
        self.assertEqual(self.client.delete(f'{self.url}{p.id}/').status_code, 404)

    def test_superficie_invalide(self):
        self.client.force_authenticate(self.u1)
        r = self.client.post(self.url, {**self.data, 'superficie': '0'})
        self.assertEqual(r.status_code, 400)

    def test_dates_incoherentes(self):
        self.client.force_authenticate(self.u1)
        r = self.client.post(self.url, {**self.data, 'date_semis': '2026-06-10',
                                        'date_recolte_prevue': '2026-06-01'})
        self.assertEqual(r.status_code, 400)

    def test_maj_statut(self):
        self.client.force_authenticate(self.u1)
        pid = self.client.post(self.url, self.data).json()['id']
        r = self.client.patch(f'{self.url}{pid}/', {'statut': 'semee'})
        self.assertEqual(r.json()['statut'], 'semee')

    def test_calendrier(self):
        today = date.today()
        for nom, d, st in [('b', today + timedelta(days=30), 'semee'),
                           ('a', today + timedelta(days=10), 'croissance'),
                           ('c', today + timedelta(days=5), 'recoltee'),
                           ('d', None, 'semee')]:
            Parcelle.objects.create(proprietaire=self.u1, nom=nom, culture='m', superficie=1,
                                    date_recolte_prevue=d, statut=st)
        self.client.force_authenticate(self.u1)
        noms = [p['nom'] for p in self.client.get(self.url + 'calendrier/').json()]
        self.assertEqual(noms, ['a', 'b'])


class RendementTests(APITestCase):
    def setUp(self):
        self.u1 = creer('r1@x.com')
        self.u2 = creer('r2@x.com')
        self.client.force_authenticate(self.u1)

    def test_rendement_enregistre_et_valide(self):
        r = self.client.post('/api/parcelles/', {
            'nom': 'P', 'culture': 'Mil', 'superficie': '2', 'statut': 'recoltee',
            'rendement_kg': '1500',
        })
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()['rendement_kg'], '1500.00')
        r = self.client.post('/api/parcelles/', {
            'nom': 'P', 'culture': 'Mil', 'superficie': '2', 'rendement_kg': '-5',
        })
        self.assertEqual(r.status_code, 400)

    def test_historique_groupe_par_saison(self):
        for nom, an, kg, ha in [('a', 2025, 1000, 2), ('b', 2025, 500, 1), ('c', 2026, 900, 3)]:
            Parcelle.objects.create(
                proprietaire=self.u1, nom=nom, culture='Mil', superficie=ha,
                statut='recoltee', rendement_kg=kg, date_recolte_prevue=date(an, 10, 1),
            )
        # à ignorer : non récoltée, sans rendement, autre utilisateur
        Parcelle.objects.create(proprietaire=self.u1, nom='x', culture='m', superficie=1, statut='semee')
        Parcelle.objects.create(proprietaire=self.u1, nom='y', culture='m', superficie=1, statut='recoltee')
        Parcelle.objects.create(proprietaire=self.u2, nom='z', culture='m', superficie=1,
                                statut='recoltee', rendement_kg=99)
        data = self.client.get('/api/parcelles/historique-rendements/').json()
        self.assertEqual([b['saison'] for b in data], [2026, 2025])
        self.assertEqual(data[1]['total_kg'], 1500.0)
        self.assertEqual(len(data[1]['parcelles']), 2)
        self.assertEqual(data[0]['parcelles'][0]['rendement_kg_ha'], 300.0)
