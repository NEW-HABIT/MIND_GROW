from django.urls import path
from .views import (
    ChildDataExportView,
    ChildSettingsView,
    ChildUsageHeartbeatView,
    ChildUsageSummaryView,
)

urlpatterns = [
    path("children/<uuid:id>/settings/", ChildSettingsView.as_view(), name="child-settings"),
    path("children/<uuid:id>/usage-summary/", ChildUsageSummaryView.as_view(), name="child-usage-summary"),
    path("children/<uuid:id>/heartbeat/", ChildUsageHeartbeatView.as_view(), name="child-heartbeat"),
    path("children/<uuid:id>/export/", ChildDataExportView.as_view(), name="child-data-export"),
]
