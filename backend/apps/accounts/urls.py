from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    ChildConsentView,
    ChildProfileDetailView,
    ChildProfileListCreateView,
    LoginView,
    LogoutView,
    MeView,
    RegisterParentView,
    SelectChildSessionView,
    VerifyParentPinView,
)

urlpatterns = [
    path("auth/register-parent/", RegisterParentView.as_view(), name="register-parent"),
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("auth/verify-pin/", VerifyParentPinView.as_view(), name="verify-parent-pin"),
    path("children/", ChildProfileListCreateView.as_view(), name="children-list-create"),
    path("children/<uuid:id>/", ChildProfileDetailView.as_view(), name="children-detail"),
    path("children/<uuid:id>/select/", SelectChildSessionView.as_view(), name="children-select"),
    path("children/<uuid:id>/consent/", ChildConsentView.as_view(), name="children-consent"),
]
