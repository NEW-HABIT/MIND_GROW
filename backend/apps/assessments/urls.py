from django.urls import path
from .views import QuizAttemptSubmitView, QuizDetailView

urlpatterns = [
    path("quizzes/<uuid:id>/", QuizDetailView.as_view(), name="quiz-detail"),
    path("quizzes/<uuid:id>/attempts/", QuizAttemptSubmitView.as_view(), name="quiz-attempt-submit"),
]
