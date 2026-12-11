from django.urls import path
from .views import (
    ActivityCompleteView,
    ActivityDetailView,
    AdminActivityDetailView,
    AdminActivityListCreateView,
    AdminCourseListCreateView,
    AdminTopicListCreateView,
    CourseListView,
    SubjectListView,
    TopicDetailView,
    YouTubeCompleteView,
    YouTubeResolveView,
    YouTubeSearchView,
)

urlpatterns = [
    path("subjects/", SubjectListView.as_view(), name="subject-list"),
    path("courses/", CourseListView.as_view(), name="course-list"),
    path("topics/<uuid:id>/", TopicDetailView.as_view(), name="topic-detail"),
    path("activities/<uuid:id>/", ActivityDetailView.as_view(), name="activity-detail"),
    path("activities/<uuid:id>/complete/", ActivityCompleteView.as_view(), name="activity-complete"),
    path("youtube/search/", YouTubeSearchView.as_view(), name="youtube-search"),
    path("youtube/resolve/", YouTubeResolveView.as_view(), name="youtube-resolve"),
    path("youtube/complete/", YouTubeCompleteView.as_view(), name="youtube-complete"),
    path("admin/courses/", AdminCourseListCreateView.as_view(), name="admin-course-list"),
    path("admin/topics/", AdminTopicListCreateView.as_view(), name="admin-topic-list"),
    path("admin/activities/", AdminActivityListCreateView.as_view(), name="admin-activity-list"),
    path("admin/activities/<uuid:id>/", AdminActivityDetailView.as_view(), name="admin-activity-detail"),
]
