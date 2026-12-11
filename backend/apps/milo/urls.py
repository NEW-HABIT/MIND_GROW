from django.urls import path
from .views import MiloAskView

urlpatterns = [
    path("milo/ask/", MiloAskView.as_view(), name="milo-ask"),
]
