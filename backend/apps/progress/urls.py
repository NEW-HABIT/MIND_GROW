from django.urls import path
from .views import ChildMasteryView, ChildProgressView, ChildRecommendationsView

urlpatterns = [
    path("children/<uuid:id>/progress/", ChildProgressView.as_view(), name="child-progress"),
    path("children/<uuid:id>/mastery/", ChildMasteryView.as_view(), name="child-mastery"),
    path("children/<uuid:id>/recommendations/", ChildRecommendationsView.as_view(), name="child-recommendations"),
]
