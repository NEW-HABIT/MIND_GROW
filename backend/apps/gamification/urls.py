from django.urls import path
from .views import ChildRewardsView, ClaimMissionRewardView, UnlockAvatarItemView

urlpatterns = [
    path("children/<uuid:id>/rewards/", ChildRewardsView.as_view(), name="child-rewards"),
    path(
        "children/<uuid:id>/missions/<uuid:mission_id>/claim/",
        ClaimMissionRewardView.as_view(),
        name="claim-mission",
    ),
    path("children/<uuid:id>/avatar/unlock/", UnlockAvatarItemView.as_view(), name="unlock-avatar"),
]
