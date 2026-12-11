from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .services import ask_milo_safely


class MiloAskView(APIView):
    """Safety-guarded Milo AI Tutor endpoint (FR-015, PRD §8.3)."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        question = str(request.data.get("question", ""))[:400]
        topic_id = request.data.get("topic_id")
        child = getattr(request, "active_child", None)
        age_band = child.age_band if child else "explorer_8_12"
        result = ask_milo_safely(question=question, age_band=age_band, topic_id=topic_id)
        return Response(result)
