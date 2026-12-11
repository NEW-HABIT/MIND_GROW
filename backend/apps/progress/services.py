"""Adaptive topic-level learner model and scikit-learn Cosine Similarity recommendation engine (FR-007, FR-011)."""
from datetime import timedelta
from django.db.models import Q
from django.utils import timezone
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from apps.catalogue.models import ApprovalStatus, Topic
from apps.controls.services import get_or_create_policy
from .models import LearningProgress, Recommendation


def update_topic_progress(
    child,
    topic: Topic,
    *,
    activity_id: str | None = None,
    quiz_score: float | None = None,
    hints_used: int = 0,
) -> LearningProgress:
    progress, _ = LearningProgress.objects.get_or_create(child=child, topic=topic)
    completed_ids = list(progress.completed_activity_ids or [])

    if activity_id and str(activity_id) not in completed_ids:
        completed_ids.append(str(activity_id))
        progress.completed_activity_ids = completed_ids

    progress.attempts_count += 1
    progress.hints_used_total += max(0, hints_used)

    published_count = max(1, topic.activities.filter(status=ApprovalStatus.PUBLISHED).count())
    activity_ratio = min(1.0, len(completed_ids) / published_count) * 40.0

    if quiz_score is not None:
        hint_penalty = min(15.0, hints_used * 3.0)
        quiz_component = max(0.0, (quiz_score * 0.60) - hint_penalty)
        new_mastery = min(100.0, max(progress.mastery_estimate * 0.4, 0.0) + activity_ratio + quiz_component)
        if quiz_score >= 80 and activity_ratio >= 20:
            new_mastery = max(new_mastery, 80.0)
    else:
        new_mastery = max(progress.mastery_estimate, min(60.0, activity_ratio + 15.0))

    progress.mastery_estimate = round(min(100.0, new_mastery), 1)
    if progress.mastery_estimate >= 75.0:
        progress.status = LearningProgress.Status.MASTERED
        progress.next_review_at = timezone.now() + timedelta(days=7)
    elif progress.mastery_estimate > 0 or completed_ids:
        progress.status = LearningProgress.Status.IN_PROGRESS
        progress.next_review_at = timezone.now() + timedelta(days=2)

    progress.save()
    return progress


def _compute_content_similarity(child, candidate_entries: list[tuple[Topic, object, object]]) -> list[float]:
    """
    Compute Cosine Similarity Sim(A, B) = (A . B) / (||A|| * ||B||) using scikit-learn
    between the learner's profile vector (interests + recent/weak topic text) and candidate topics.
    """
    if not candidate_entries:
        return []

    interests_text = " ".join(str(i) for i in (child.interests or []))
    progress_history = LearningProgress.objects.filter(child=child).select_related(
        "topic", "topic__course", "topic__course__subject"
    )
    history_tokens = []
    for p in progress_history:
        weight = 2 if p.mastery_estimate < 60.0 else 1
        snippet = f"{p.topic.course.subject.title} {p.topic.title} {p.topic.description}"
        history_tokens.extend([snippet] * weight)

    learner_doc = f"{interests_text} {' '.join(history_tokens)} {child.age_band}".strip()
    if not learner_doc:
        learner_doc = "math science stories arts learning"

    candidate_docs = [
        f"{topic.course.subject.title} {topic.title} {topic.description} {act.title} {act.summary} {topic.difficulty}"
        for topic, act, _ in candidate_entries
    ]

    try:
        vectorizer = TfidfVectorizer(stop_words="english")
        tfidf_matrix = vectorizer.fit_transform([learner_doc, *candidate_docs])
        sims = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
        return [round(float(s), 4) for s in sims]
    except ValueError:
        return [0.0 for _ in candidate_entries]


def generate_recommendations_for_child(child, limit: int = 4) -> list[dict]:
    """Hybrid Rule-Based + scikit-learn Cosine Similarity recommendation engine."""
    policy = get_or_create_policy(child)
    blocked_slugs = set(policy.blocked_subject_slugs or [])

    topics = (
        Topic.objects.filter(
            status=ApprovalStatus.PUBLISHED,
            course__status=ApprovalStatus.PUBLISHED,
            course__subject__is_active=True,
        )
        .filter(Q(course__age_band="all") | Q(course__age_band=child.age_band))
        .select_related("course", "course__subject", "prerequisite_topic")
        .order_by("course__subject__order", "course__order", "order")
    )

    progress_map = {
        p.topic_id: p for p in LearningProgress.objects.filter(child=child).select_related("topic")
    }
    now = timezone.now()
    eligible: list[tuple[Topic, object, object]] = []

    for topic in topics:
        if topic.course.subject.slug in blocked_slugs:
            continue
        if topic.prerequisite_topic_id:
            prereq_prog = progress_map.get(topic.prerequisite_topic_id)
            if not prereq_prog or prereq_prog.mastery_estimate < 60.0:
                continue

        prog = progress_map.get(topic.id)
        completed_ids = set(prog.completed_activity_ids or []) if prog else set()
        activities = list(topic.activities.filter(status=ApprovalStatus.PUBLISHED).order_by("order"))
        if not activities:
            continue

        next_act = next((a for a in activities if str(a.id) not in completed_ids), activities[0])
        if prog and prog.status == LearningProgress.Status.MASTERED and not (
            prog.next_review_at and prog.next_review_at <= now
        ):
            continue
        eligible.append((topic, next_act, prog))

    similarities = _compute_content_similarity(child, eligible)
    scored_candidates = []

    for idx, (topic, next_act, prog) in enumerate(eligible):
        sim_score = similarities[idx] if idx < len(similarities) else 0.0
        if prog and prog.mastery_estimate < 60.0 and prog.attempts_count > 0:
            priority = 100.0 + sim_score * 20.0
            rule_tag = "remediation"
            reason = (
                f"Extra practice in '{topic.title}' to strengthen confidence "
                f"(mastery: {prog.mastery_estimate:.0f}%, cosine match: {sim_score:.2f})."
            )
        elif prog and prog.next_review_at and prog.next_review_at <= now:
            priority = 85.0 + sim_score * 20.0
            rule_tag = "spaced_revision"
            reason = f"Spaced revision for '{topic.title}' (cosine match: {sim_score:.2f})."
        else:
            priority = 65.0 + sim_score * 30.0
            rule_tag = "cosine_content_match" if sim_score >= 0.1 else "next_in_path"
            reason = (
                f"Selected via Cosine Similarity ({sim_score:.2f}) matching "
                f"{child.display_name}'s interests in {topic.course.subject.title}."
            )

        scored_candidates.append((priority, sim_score, topic, next_act, rule_tag, reason))

    scored_candidates.sort(key=lambda item: item[0], reverse=True)
    results = []
    for _, sim_score, topic, act, rule_tag, reason in scored_candidates[:limit]:
        Recommendation.objects.get_or_create(
            child=child,
            topic=topic,
            activity=act,
            rule_tag=rule_tag,
            defaults={"reason": reason},
        )
        results.append(
            {
                "topic_id": str(topic.id),
                "topic_title": topic.title,
                "subject": topic.course.subject.title,
                "subject_slug": topic.course.subject.slug,
                "activity_id": str(act.id),
                "activity_title": act.title,
                "activity_type": act.activity_type,
                "thumbnail_url": act.thumbnail_url,
                "duration_minutes": act.duration_minutes,
                "similarity_score": sim_score,
                "rule_tag": rule_tag,
                "reason": reason,
            }
        )
    return results
