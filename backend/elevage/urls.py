from rest_framework.routers import DefaultRouter

from .views import AnimalViewSet, PeseeViewSet, ReproductionViewSet, SuiviSanitaireViewSet

router = DefaultRouter()
router.register('animaux', AnimalViewSet, basename='animal')
router.register('suivis-sanitaires', SuiviSanitaireViewSet, basename='suivi-sanitaire')
router.register('reproductions', ReproductionViewSet, basename='reproduction')
router.register('pesees', PeseeViewSet, basename='pesee')
urlpatterns = router.urls
