from django.contrib import admin

from .models import Animal, Pesee, Reproduction, SuiviSanitaire

admin.site.register(Animal)
admin.site.register(SuiviSanitaire)
admin.site.register(Reproduction)
admin.site.register(Pesee)
