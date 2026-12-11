"""Serializers for curriculum catalogue and Admin CMS."""
from rest_framework import serializers
from .models import Course, LearningActivity, Subject, Topic


class LearningActivitySerializer(serializers.ModelSerializer):
    topic_title = serializers.CharField(source="topic.title", read_only=True)
    subject_slug = serializers.CharField(source="topic.course.subject.slug", read_only=True)

    class Meta:
        model = LearningActivity
        fields = [
            "id",
            "topic",
            "topic_title",
            "subject_slug",
            "title",
            "summary",
            "activity_type",
            "content_data",
            "thumbnail_url",
            "duration_minutes",
            "xp_reward",
            "coin_reward",
            "order",
            "status",
            "created_at",
        ]


class TopicSerializer(serializers.ModelSerializer):
    activities = serializers.SerializerMethodField()
    quizzes = serializers.SerializerMethodField()
    subject_slug = serializers.CharField(source="course.subject.slug", read_only=True)
    subject_title = serializers.CharField(source="course.subject.title", read_only=True)

    class Meta:
        model = Topic
        fields = [
            "id",
            "course",
            "subject_slug",
            "subject_title",
            "title",
            "description",
            "difficulty",
            "prerequisite_topic",
            "order",
            "status",
            "activities",
            "quizzes",
        ]

    def get_activities(self, obj: Topic):
        qs = obj.activities.filter(status="published").order_by("order")
        return LearningActivitySerializer(qs, many=True).data

    def get_quizzes(self, obj: Topic):
        return [
            {
                "id": str(q.id),
                "title": q.title,
                "pass_score": q.pass_score,
                "xp_reward": q.xp_reward,
                "coin_reward": q.coin_reward,
                "is_boss_challenge": q.is_boss_challenge,
                "question_count": q.questions.count(),
            }
            for q in obj.quizzes.filter(status="published")
        ]


class CourseSerializer(serializers.ModelSerializer):
    subject_title = serializers.CharField(source="subject.title", read_only=True)
    subject_slug = serializers.CharField(source="subject.slug", read_only=True)
    topics = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = ["id", "subject", "subject_title", "subject_slug", "title", "description", "age_band", "order", "status", "topics"]

    def get_topics(self, obj: Course):
        qs = obj.topics.filter(status="published").order_by("order")
        return TopicSerializer(qs, many=True).data


class SubjectSerializer(serializers.ModelSerializer):
    course_count = serializers.SerializerMethodField()

    class Meta:
        model = Subject
        fields = ["id", "slug", "title", "description", "icon_name", "color_theme", "order", "is_active", "course_count"]

    def get_course_count(self, obj: Subject) -> int:
        return obj.courses.filter(status="published").count()
