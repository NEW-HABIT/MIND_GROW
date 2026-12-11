"""Gamification rewards, missions, and avatar cosmetic shop endpoints (FR-008, FR-009, FR-010)."""
from django.db import transaction
from django.db.models import Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import resolve_authorized_child
from .models import ChildInventory, Mission, MissionProgress, RewardItem, RewardTransaction
from .services import _current_period_key, award_learning_reward


class ChildRewardsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Not authorized to view rewards for this child.")

        owned_ids = set(ChildInventory.objects.filter(child=child).values_list("reward_id", flat=True))
        equipped_ids = set(
            ChildInventory.objects.filter(child=child, equipped=True).values_list("reward_id", flat=True)
        )

        badges = []
        avatar_items = []
        for item in RewardItem.objects.all().order_by("coin_cost", "title"):
            payload = {
                "id": str(item.id),
                "slug": item.slug,
                "title": item.title,
                "description": item.description,
                "reward_type": item.reward_type,
                "coin_cost": item.coin_cost,
                "icon_symbol": item.icon_symbol,
                "color_class": item.color_class,
                "unlocked": item.id in owned_ids,
                "equipped": item.id in equipped_ids,
            }
            if item.reward_type == RewardItem.RewardType.BADGE:
                badges.append(payload)
            else:
                avatar_items.append(payload)

        missions_data = []
        for mission in Mission.objects.filter(is_active=True):
            period_key = _current_period_key(mission.cadence)
            prog = MissionProgress.objects.filter(
                child=child, mission=mission, period_key=period_key
            ).first()
            missions_data.append(
                {
                    "id": str(mission.id),
                    "slug": mission.slug,
                    "title": mission.title,
                    "description": mission.description,
                    "cadence": mission.cadence,
                    "target_count": mission.target_count,
                    "current_count": prog.current_count if prog else 0,
                    "completed": prog.completed if prog else False,
                    "claimed": prog.claimed if prog else False,
                    "xp_reward": mission.xp_reward,
                    "coin_reward": mission.coin_reward,
                }
            )

        tx_totals = {
            row["category"]: int(row["total"] or 0)
            for row in RewardTransaction.objects.filter(child=child, xp_delta__gt=0)
            .values("category")
            .annotate(total=Sum("xp_delta"))
        }
        p_v = tx_totals.get(RewardTransaction.Category.VIDEO_ACTIVITY, 0)
        p_q = tx_totals.get(RewardTransaction.Category.QUIZ, 0)
        p_g = tx_totals.get(RewardTransaction.Category.GAME, 0)
        bonus = tx_totals.get(RewardTransaction.Category.MISSION, 0)

        return Response(
            {
                "child_id": str(child.id),
                "xp": child.xp,
                "level": child.level,
                "coins": child.coins,
                "gamification_breakdown": {
                    "p_v": p_v,
                    "p_q": p_q,
                    "p_g": p_g,
                    "mission_bonus": bonus,
                    "formula_total": p_v + p_q + p_g + bonus,
                },
                "badges": badges,
                "avatar_items": avatar_items,
                "missions": missions_data,
            }
        )


class ClaimMissionRewardView(APIView):
    """Idempotently claim a completed daily/weekly mission reward."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, id, mission_id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Not authorized to claim rewards for this child.")

        mission = Mission.objects.filter(id=mission_id, is_active=True).first()
        if not mission:
            return Response({"detail": "Mission not found."}, status=status.HTTP_404_NOT_FOUND)

        period_key = _current_period_key(mission.cadence)
        prog = MissionProgress.objects.select_for_update().filter(
            child=child, mission=mission, period_key=period_key
        ).first()

        if not prog or not prog.completed:
            return Response(
                {"detail": "Complete the mission goal before claiming."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if prog.claimed:
            return Response(
                {"detail": "Mission reward already claimed for this period."},
                status=status.HTTP_409_CONFLICT,
            )

        awarded, updated_child = award_learning_reward(
            child,
            idempotency_key=f"mission:{mission.id}:{period_key}",
            xp_delta=mission.xp_reward,
            coin_delta=mission.coin_reward,
            reason=f"Mission completed: {mission.title}",
            category=RewardTransaction.Category.MISSION,
        )
        prog.claimed = True
        prog.claimed_at = timezone.now()
        prog.save(update_fields=["claimed", "claimed_at"])

        return Response(
            {
                "claimed": True,
                "awarded": awarded,
                "xp": updated_child.xp,
                "level": updated_child.level,
                "coins": updated_child.coins,
            }
        )


class UnlockAvatarItemView(APIView):
    """Spend earned non-monetary learning coins on an approved avatar cosmetic."""

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Not authorized to customize this child's avatar.")

        reward_id = request.data.get("reward_id")
        item = RewardItem.objects.filter(
            id=reward_id, reward_type=RewardItem.RewardType.AVATAR_ITEM
        ).first()
        if not item:
            return Response({"detail": "Avatar item not found."}, status=status.HTTP_404_NOT_FOUND)

        if ChildInventory.objects.filter(child=child, reward=item).exists():
            return Response({"detail": "Item already unlocked."}, status=status.HTTP_409_CONFLICT)

        if child.coins < item.coin_cost:
            return Response(
                {"detail": f"Need {item.coin_cost} coins to unlock {item.title}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        _, updated_child = award_learning_reward(
            child,
            idempotency_key=f"unlock_avatar:{item.id}",
            xp_delta=0,
            coin_delta=-item.coin_cost,
            reason=f"Unlocked avatar item: {item.title}",
            category=RewardTransaction.Category.AVATAR,
        )
        ChildInventory.objects.create(child=child, reward=item, equipped=True)
        updated_child.avatar_id = item.slug
        updated_child.save(update_fields=["avatar_id"])

        return Response(
            {
                "unlocked": True,
                "avatar_id": updated_child.avatar_id,
                "coins": updated_child.coins,
            }
        )
