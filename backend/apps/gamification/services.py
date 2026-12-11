"""Transactional, idempotent gamification and mission progression services (FR-008, FR-009)."""
from django.db import IntegrityError, transaction
from django.utils import timezone
from apps.accounts.models import ChildProfile
from .models import ChildInventory, Mission, MissionProgress, RewardItem, RewardTransaction


def _current_period_key(cadence: str) -> str:
    now = timezone.localtime()
    if cadence == Mission.Cadence.WEEKLY:
        iso_year, iso_week, _ = now.isocalendar()
        return f"{iso_year}-W{iso_week:02d}"
    return now.date().isoformat()


@transaction.atomic
def award_learning_reward(
    child: ChildProfile,
    *,
    idempotency_key: str,
    xp_delta: int,
    coin_delta: int,
    reason: str,
    category: str = RewardTransaction.Category.VIDEO_ACTIVITY,
) -> tuple[bool, ChildProfile]:
    """Award XP & coins exactly once per idempotency_key (anti-replay)."""
    try:
        with transaction.atomic():
            RewardTransaction.objects.create(
                child=child,
                idempotency_key=idempotency_key,
                category=category,
                xp_delta=xp_delta,
                coin_delta=coin_delta,
                reason=reason,
            )
    except IntegrityError:
        child.refresh_from_db()
        return False, child

    locked_child = ChildProfile.objects.select_for_update().get(id=child.id)
    locked_child.xp = max(0, locked_child.xp + xp_delta)
    locked_child.coins = max(0, locked_child.coins + coin_delta)
    locked_child.level = 1 + (locked_child.xp // 100)
    locked_child.save(update_fields=["xp", "coins", "level", "updated_at"])

    _evaluate_milestone_badges(locked_child)
    return True, locked_child


def _evaluate_milestone_badges(child: ChildProfile) -> None:
    """Grant earned achievement badges without duplicate rows."""
    tx_count = RewardTransaction.objects.filter(child=child, xp_delta__gt=0).count()
    rules = {
        "first-steps": tx_count >= 1,
        "rising-star": child.xp >= 100,
        "dedicated-learner": tx_count >= 5,
    }
    for slug, earned in rules.items():
        if earned:
            item = RewardItem.objects.filter(slug=slug, reward_type=RewardItem.RewardType.BADGE).first()
            if item:
                ChildInventory.objects.get_or_create(child=child, reward=item)


def advance_missions(child: ChildProfile, action_type: str) -> list[MissionProgress]:
    """Increment finite active daily/weekly missions for this action_type."""
    updated = []
    for mission in Mission.objects.filter(is_active=True, action_type=action_type):
        period_key = _current_period_key(mission.cadence)
        prog, _ = MissionProgress.objects.get_or_create(
            child=child,
            mission=mission,
            period_key=period_key,
        )
        if not prog.completed:
            prog.current_count = min(mission.target_count, prog.current_count + 1)
            if prog.current_count >= mission.target_count:
                prog.completed = True
            prog.save()
        updated.append(prog)
    return updated
