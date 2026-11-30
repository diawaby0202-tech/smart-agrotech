from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Parcelle
from .serializers import ParcelleSerializer


class ParcelleViewSet(viewsets.ModelViewSet):
    """CRUD des parcelles de l'utilisateur connecté (RF-06, RF-07)."""
    serializer_class = ParcelleSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Parcelle.objects.filter(proprietaire=self.request.user)
        statut = self.request.query_params.get('statut')
        if statut:
            qs = qs.filter(statut=statut)
        return qs

    def perform_create(self, serializer):
        # Seuls les producteurs et admins peuvent créer des parcelles
        if self.request.user.role not in ['producteur', 'admin']:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Seuls les producteurs peuvent créer des parcelles")
        serializer.save(proprietaire=self.request.user)

    @action(detail=False, methods=['get'])
    def calendrier(self, request):
        """Parcelles non récoltées triées par date de récolte prévue (RF-08)."""
        qs = (
            self.get_queryset()
            .exclude(statut='recoltee')
            .exclude(date_recolte_prevue__isnull=True)
            .order_by('date_recolte_prevue')
        )
        return Response(self.get_serializer(qs, many=True).data)

    @action(detail=False, methods=['get'], url_path='historique-rendements')
    def historique_rendements(self, request):
        """Rendements des parcelles récoltées, regroupés par saison (année).

        La saison est l'année de la récolte prévue (à défaut : du semis, puis de la création).
        """
        qs = self.get_queryset().filter(statut='recoltee', rendement_kg__isnull=False)
        saisons = {}
        for p in qs:
            reference = p.date_recolte_prevue or p.date_semis or p.date_creation.date()
            saison = reference.year
            ha = float(p.superficie)
            kg = float(p.rendement_kg)
            bloc = saisons.setdefault(saison, {'saison': saison, 'total_kg': 0.0, 'parcelles': []})
            bloc['total_kg'] += kg
            bloc['parcelles'].append({
                'id': p.id,
                'nom': p.nom,
                'culture': p.culture,
                'superficie': ha,
                'rendement_kg': kg,
                'rendement_kg_ha': round(kg / ha, 1) if ha else None,
            })
        resultat = sorted(saisons.values(), key=lambda b: b['saison'], reverse=True)
        for bloc in resultat:
            bloc['total_kg'] = round(bloc['total_kg'], 2)
        return Response(resultat)
