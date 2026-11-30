from rest_framework import serializers

from .models import Animal, Pesee, Reproduction, SuiviSanitaire


class AnimalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Animal
        fields = [
            'id', 'espece', 'race', 'identifiant', 'effectif',
            'date_naissance', 'notes', 'date_creation',
        ]
        read_only_fields = ['id', 'date_creation']

    def validate_effectif(self, value):
        if value < 1:
            raise serializers.ValidationError("L'effectif doit être au moins 1.")
        return value


class SuiviSanitaireSerializer(serializers.ModelSerializer):
    class Meta:
        model = SuiviSanitaire
        fields = ['id', 'animal', 'type', 'date', 'description', 'prochaine_echeance']
        read_only_fields = ['id']

    def validate_animal(self, animal):
        if animal.proprietaire != self.context['request'].user:
            raise serializers.ValidationError("Cet animal ne vous appartient pas.")
        return animal

    def validate(self, data):
        date = data.get('date', getattr(self.instance, 'date', None))
        ech = data.get('prochaine_echeance', getattr(self.instance, 'prochaine_echeance', None))
        if date and ech and ech < date:
            raise serializers.ValidationError("L'échéance doit être après la date du suivi.")
        return data


class _AnimalDuProprietaireMixin:
    def validate_animal(self, animal):
        if animal.proprietaire != self.context['request'].user:
            raise serializers.ValidationError("Cet animal ne vous appartient pas.")
        return animal


class ReproductionSerializer(_AnimalDuProprietaireMixin, serializers.ModelSerializer):
    class Meta:
        model = Reproduction
        fields = [
            'id', 'animal', 'date_saillie', 'date_mise_bas_prevue',
            'date_mise_bas', 'nb_petits', 'notes',
        ]
        read_only_fields = ['id']

    def validate(self, data):
        get = lambda k: data.get(k, getattr(self.instance, k, None))
        saillie = get('date_saillie')
        for champ in ('date_mise_bas_prevue', 'date_mise_bas'):
            valeur = get(champ)
            if saillie and valeur and valeur < saillie:
                raise serializers.ValidationError(
                    'La mise bas doit être après la date de saillie.'
                )
        return data


class PeseeSerializer(_AnimalDuProprietaireMixin, serializers.ModelSerializer):
    class Meta:
        model = Pesee
        fields = ['id', 'animal', 'date', 'poids_kg']
        read_only_fields = ['id']

    def validate_poids_kg(self, value):
        if value <= 0:
            raise serializers.ValidationError('Le poids doit être positif.')
        return value
