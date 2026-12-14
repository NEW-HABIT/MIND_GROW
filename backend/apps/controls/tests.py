from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import ChildProfile, ConsentRecord, User
from apps.assessments.models import Quiz, QuizAttempt
from apps.catalogue.models import ApprovalStatus, Course, Subject, Topic
from apps.controls.models import UsageEvent
from apps.gamification.models import RewardTransaction
from apps.progress.models import LearningProgress


class ParentRealtimeAnalyticsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.parent = User.objects.create_user(
            email="parent@example.com",
            password="Password123!",
            full_name="Parent One",
            role=User.Role.PARENT,
        )
        self.other_parent = User.objects.create_user(
            email="other@example.com",
            password="Password123!",
            full_name="Other Parent",
            role=User.Role.PARENT,
        )
        self.child_a = ChildProfile.objects.create(
            parent=self.parent,
            display_name="Aarav",
            age_band=ChildProfile.AgeBand.EARLY_5_7,
            xp=120,
            level=2,
            coins=45,
        )
        self.child_b = ChildProfile.objects.create(
            parent=self.parent,
            display_name="Meera",
            age_band=ChildProfile.AgeBand.EXPLORER_8_12,
            xp=240,
            level=3,
            coins=80,
        )
        self.other_child = ChildProfile.objects.create(
            parent=self.other_parent,
            display_name="Hidden Kid",
        )
        ConsentRecord.objects.create(
            child=self.child_a,
            parent=self.parent,
            status=ConsentRecord.Status.GRANTED,
        )

        self.subject = Subject.objects.create(slug="math", title="Math")
        self.course = Course.objects.create(subject=self.subject, title="Numbers 101")
        self.topic = Topic.objects.create(
            course=self.course,
            title="Addition",
            status=ApprovalStatus.PUBLISHED,
        )
        self.quiz = Quiz.objects.create(topic=self.topic, title="Addition Check")

        UsageEvent.objects.create(child=self.child_a, duration_minutes=12, subject_slug="math")
        LearningProgress.objects.create(
            child=self.child_a,
            topic=self.topic,
            mastery_estimate=88.0,
            status=LearningProgress.Status.MASTERED,
            completed_activity_ids=["act-1"],
        )
        QuizAttempt.objects.create(
            child=self.child_a,
            quiz=self.quiz,
            score_percent=90.0,
            passed=True,
        )
        RewardTransaction.objects.create(
            child=self.child_a,
            idempotency_key="tx-1",
            xp_delta=40,
            coin_delta=15,
            reason="Completed Addition Check",
        )

    def test_requires_parent_authentication(self):
        res = self.client.get("/api/parent/analytics/")
        self.assertEqual(res.status_code, 401)

    def test_aggregates_only_own_children_and_live_metrics(self):
        self.client.force_authenticate(user=self.parent)
        res = self.client.get("/api/parent/analytics/")
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertEqual(data["overview"]["total_children"], 2)
        self.assertEqual(data["overview"]["active_now_count"], 1)
        self.assertEqual(data["overview"]["total_minutes_today"], 12)
        self.assertEqual(data["overview"]["total_topics_mastered"], 1)
        self.assertEqual(data["overview"]["total_xp"], 360)
        self.assertEqual(data["overview"]["average_quiz_score"], 90.0)

        names = [c["display_name"] for c in data["children"]]
        self.assertEqual(names, ["Aarav", "Meera"])
        self.assertNotIn("Hidden Kid", names)

        aarav = data["children"][0]
        self.assertTrue(aarav["is_active_now"])
        self.assertEqual(aarav["current_subject"], "math")
        self.assertEqual(aarav["consent_status"], "granted")
        self.assertEqual(aarav["topics_mastered"], 1)

        meera = data["children"][1]
        self.assertFalse(meera["is_active_now"])
        self.assertEqual(meera["used_minutes_today"], 0)

        self.assertEqual(len(data["weekly_family_usage"]), 7)
        self.assertGreaterEqual(len(data["live_feed"]), 3)
        self.assertTrue(any(s["subject_slug"] == "math" for s in data["subject_breakdown"]))
        self.assertTrue(len(data["insights"]) >= 1)
