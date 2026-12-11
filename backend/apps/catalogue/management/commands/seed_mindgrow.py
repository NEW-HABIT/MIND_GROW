"""Idempotent seed command populating MindGrow curriculum, quizzes, rewards, and missions."""
from django.core.management.base import BaseCommand
from apps.accounts.models import ChildProfile, ConsentRecord, User
from apps.assessments.models import Question, Quiz
from apps.catalogue.models import ApprovalStatus, Course, LearningActivity, Subject, Topic
from apps.controls.models import ScreenTimePolicy
from apps.gamification.models import Mission, RewardItem


class Command(BaseCommand):
    help = "Seed MindGrow subjects, courses, topics, activities, quizzes, rewards, missions, and demo users."

    def handle(self, *args, **options):
        # 1. Demo Admin & Parent
        admin_user, created_a = User.objects.get_or_create(
            email="admin@mindgrow.app",
            defaults={
                "full_name": "MindGrow Curator",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created_a or not admin_user.check_password("MindGrowAdmin!2026"):
            admin_user.set_password("MindGrowAdmin!2026")
            admin_user.save()

        parent_user, created_p = User.objects.get_or_create(
            email="parent@mindgrow.app",
            defaults={"full_name": "Asha Sharma", "role": User.Role.PARENT},
        )
        if created_p or not parent_user.check_password("MindGrowParent!2026"):
            parent_user.set_password("MindGrowParent!2026")
            parent_user.set_parent_pin("1234")
            parent_user.save()

        child, _ = ChildProfile.objects.get_or_create(
            parent=parent_user,
            display_name="Champ",
            defaults={
                "age_band": ChildProfile.AgeBand.EARLY_5_7,
                "interests": ["Math", "Space", "Stories"],
                "avatar_id": "astro-kid",
                "xp": 120,
                "level": 2,
                "coins": 120,
            },
        )
        if not child.has_granted_consent:
            c = ConsentRecord.objects.create(
                child=child,
                parent=parent_user,
                policy_version="v1.0-2026-12",
            )
            c.mark_granted("seed-demo-parent-verified")
        ScreenTimePolicy.objects.get_or_create(child=child)

        # 2. Subjects
        stories, _ = Subject.objects.get_or_create(
            slug="stories",
            defaults={"title": "Stories", "description": "Interactive reading & comprehension", "icon_name": "book", "color_theme": "indigo", "order": 1},
        )
        math, _ = Subject.objects.get_or_create(
            slug="math",
            defaults={"title": "Math", "description": "Numbers, arithmetic, shapes & patterns", "icon_name": "calculator", "color_theme": "rose", "order": 2},
        )
        science, _ = Subject.objects.get_or_create(
            slug="science",
            defaults={"title": "Science", "description": "Space, animals & nature discovery", "icon_name": "sparkles", "color_theme": "teal", "order": 3},
        )
        arts, _ = Subject.objects.get_or_create(
            slug="arts",
            defaults={"title": "Arts", "description": "Patterns, colors & creative thinking", "icon_name": "palette", "color_theme": "amber", "order": 4},
        )

        # 3. Courses & Topics
        math_course, _ = Course.objects.get_or_create(
            subject=math,
            title="Number Adventures",
            defaults={"description": "Foundational counting, arithmetic & shapes", "age_band": "all", "order": 1, "status": ApprovalStatus.PUBLISHED},
        )
        counting_topic, _ = Topic.objects.get_or_create(
            course=math_course,
            title="Counting Fun",
            defaults={"description": "Learn numbers 1 to 10 with visual objects", "difficulty": "easy", "order": 1, "status": ApprovalStatus.PUBLISHED},
        )
        add_topic, _ = Topic.objects.get_or_create(
            course=math_course,
            title="Add & Subtract",
            defaults={
                "description": "Combine and take away groups up to 20",
                "difficulty": "easy",
                "prerequisite_topic": counting_topic,
                "order": 2,
                "status": ApprovalStatus.PUBLISHED,
            },
        )
        shapes_topic, _ = Topic.objects.get_or_create(
            course=math_course,
            title="Shapes Around Us",
            defaults={"description": "Identify circles, triangles, squares & patterns", "difficulty": "medium", "order": 3, "status": ApprovalStatus.PUBLISHED},
        )

        story_course, _ = Course.objects.get_or_create(
            subject=stories,
            title="World of Stories",
            defaults={"description": "Interactive animal & dinosaur tales", "age_band": "all", "order": 1, "status": ApprovalStatus.PUBLISHED},
        )
        abc_topic, _ = Topic.objects.get_or_create(
            course=story_course,
            title="Alphabet World (A–Z)",
            defaults={"description": "Trace letters A to Z and learn phonics!", "difficulty": "easy", "order": 1, "status": ApprovalStatus.PUBLISHED},
        )
        jungle_topic, _ = Topic.objects.get_or_create(
            course=story_course,
            title="The Jungle Adventure",
            defaults={"description": "Read along with Leo the Lion Cub", "difficulty": "easy", "order": 2, "status": ApprovalStatus.PUBLISHED},
        )

        science_course, _ = Course.objects.get_or_create(
            subject=science,
            title="Space & Nature",
            defaults={"description": "Explore planets, stars & habitats", "age_band": "all", "order": 1, "status": ApprovalStatus.PUBLISHED},
        )
        space_topic, _ = Topic.objects.get_or_create(
            course=science_course,
            title="Space Explorer",
            defaults={"description": "Journey across our Solar System", "difficulty": "medium", "order": 1, "status": ApprovalStatus.PUBLISHED},
        )

        arts_course, _ = Course.objects.get_or_create(
            subject=arts,
            title="Creative Patterns",
            defaults={"description": "Colors, rhythm & visual logic", "age_band": "all", "order": 1, "status": ApprovalStatus.PUBLISHED},
        )
        patterns_topic, _ = Topic.objects.get_or_create(
            course=arts_course,
            title="Patterns Play",
            defaults={"description": "Complete joyful shape and color sequences", "difficulty": "easy", "order": 1, "status": ApprovalStatus.PUBLISHED},
        )

        # 4. Learning Activities
        activities_spec = [
            (
                counting_topic,
                "Count the Jungle Stars",
                "Interactive guided lesson on counting 1 to 10.",
                LearningActivity.ActivityType.LESSON,
                "/images/daily-star.jpg",
                {
                    "steps": [
                        {"title": "Meet the Number Line", "body": "Count step by step: 1, 2, 3, 4, 5! Each star adds one more."},
                        {"title": "Group by Five", "body": "Five fingers on one hand make counting big groups quick and fun!"},
                        {"title": "Count to Ten", "body": "Two hands together make 5 + 5 = 10 bright stars."},
                    ]
                },
            ),
            (
                add_topic,
                "Number Hop Mini-Game",
                "Solve quick addition clues to help Monster cross the bridge!",
                LearningActivity.ActivityType.GAME,
                "/images/math-monster.jpg",
                {
                    "game_mode": "number_hop",
                    "steps": [
                        {"title": "How to Play", "body": "Read the sum like 2 + 3 = ? and tap the matching stepping stone!"},
                    ],
                },
            ),
            (
                shapes_topic,
                "Shape Detective",
                "Spot triangles, squares, and circles around everyday objects.",
                LearningActivity.ActivityType.PUZZLE,
                "/images/math-monster.jpg",
                {
                    "steps": [
                        {"title": "3 Sides = Triangle", "body": "Look for slices of pizza or rooftops with 3 straight sides."},
                        {"title": "4 Equal Sides = Square", "body": "A chessboard tile has 4 equal sides and 4 corners!"},
                    ]
                },
            ),
            (
                jungle_topic,
                "The Jungle Adventure",
                "Follow Leo the Lion Cub as he helps his forest friends.",
                LearningActivity.ActivityType.STORY,
                "/images/jungle-lion.jpg",
                {
                    "steps": [
                        {"title": "Chapter 1: Sunny Morning", "body": "Leo woke up under the tall banyan tree and heard a friendly chirp."},
                        {"title": "Chapter 2: Sharing Berries", "body": "Leo shared 4 sweet berries with Pip the Monkey. Sharing makes everyone smile!"},
                        {"title": "Chapter 3: Home Safe", "body": "Before sunset, Leo followed the river path back to his cozy den."},
                    ]
                },
            ),
            (
                space_topic,
                "Planet Orbit Explorer",
                "Discover why Earth is blue and how planets orbit the Sun.",
                LearningActivity.ActivityType.GAME,
                "/images/space-explorer.jpg",
                {
                    "game_mode": "planet_orbit",
                    "steps": [
                        {"title": "Mission Briefing", "body": "Earth is the 3rd planet from the Sun, covered mostly in water!"},
                    ],
                },
            ),
            (
                patterns_topic,
                "Dino Pattern Builder",
                "Complete colorful sequences to feed friendly dinosaurs.",
                LearningActivity.ActivityType.GAME,
                "/images/dino-world.jpg",
                {
                    "game_mode": "dino_pattern",
                    "steps": [
                        {"title": "Spot the Rule", "body": "Look for what repeats: Red, Blue, Red, Blue... what comes next?"},
                    ],
                },
            ),
            (
                abc_topic,
                "Alphabet Tracing Adventure (A–Z)",
                "Draw letters A to Z and hear A for Apple with pictures!",
                LearningActivity.ActivityType.GAME,
                "/images/alphabet-abc.jpg",
                {
                    "game_mode": "alphabet_trace",
                    "steps": [
                        {"title": "Trace & Learn A–Z", "body": "Draw each letter inside the guide to unlock its picture and phonics sound!"},
                    ],
                },
            ),
            (
                counting_topic,
                "Watch & Learn: Counting 1 to 10",
                "Safe, ad-minimized educational video on counting numbers.",
                LearningActivity.ActivityType.VIDEO,
                "https://i.ytimg.com/vi/DR-cfDsHCGA/hqdefault.jpg",
                {
                    "youtube_id": "DR-cfDsHCGA",
                    "embed_url": "https://www.youtube-nocookie.com/embed/DR-cfDsHCGA?rel=0&modestbranding=1",
                    "steps": [
                        {"title": "Watch & Count Along", "body": "Watch the video and count from 1 to 10, then claim your Pv video points!"},
                    ],
                },
            ),
            (
                space_topic,
                "Watch & Learn: Solar System 101",
                "Explore planets and moons in our solar system!",
                LearningActivity.ActivityType.VIDEO,
                "https://i.ytimg.com/vi/libKVRa01L8/hqdefault.jpg",
                {
                    "youtube_id": "libKVRa01L8",
                    "embed_url": "https://www.youtube-nocookie.com/embed/libKVRa01L8?rel=0&modestbranding=1",
                    "steps": [
                        {"title": "Space Video Quest", "body": "Watch how the 8 planets orbit the Sun and earn Pv learning points!"},
                    ],
                },
            ),
        ]

        for idx, (topic, title, summary, atype, thumb, cdata) in enumerate(activities_spec, start=1):
            LearningActivity.objects.get_or_create(
                topic=topic,
                title=title,
                defaults={
                    "summary": summary,
                    "activity_type": atype,
                    "thumbnail_url": thumb,
                    "content_data": cdata,
                    "duration_minutes": 5,
                    "xp_reward": 30,
                    "coin_reward": 15,
                    "order": idx,
                    "status": ApprovalStatus.PUBLISHED,
                    "created_by": admin_user,
                },
            )

        # 5. Quizzes & Questions
        math_quiz, _ = Quiz.objects.get_or_create(
            topic=counting_topic,
            title="Counting Fun Checkpoint",
            defaults={"description": "Check your counting skills!", "pass_score": 60, "xp_reward": 40, "coin_reward": 20, "status": ApprovalStatus.PUBLISHED},
        )
        if not math_quiz.questions.exists():
            Question.objects.create(
                quiz=math_quiz,
                question_type=Question.QuestionType.MCQ,
                prompt="If you have 3 red apples and get 2 more, how many apples do you have?",
                options=["4", "5", "6", "7"],
                correct_answer="5",
                hint="Start at 3 and count up 2 steps: 4, then...",
                explanation="3 + 2 = 5 apples!",
                order=1,
            )
            Question.objects.create(
                quiz=math_quiz,
                question_type=Question.QuestionType.MCQ,
                prompt="Which number comes right after 8?",
                options=["7", "9", "10", "6"],
                correct_answer="9",
                hint="Count from 6: six, seven, eight...",
                explanation="9 comes right after 8!",
                order=2,
            )

        add_quiz, _ = Quiz.objects.get_or_create(
            topic=add_topic,
            title="Monster Boss Challenge: Add & Subtract",
            defaults={"description": "Boss challenge combining addition & subtraction!", "pass_score": 60, "xp_reward": 60, "coin_reward": 30, "is_boss_challenge": True, "status": ApprovalStatus.PUBLISHED},
        )
        if not add_quiz.questions.exists():
            Question.objects.create(
                quiz=add_quiz,
                question_type=Question.QuestionType.MCQ,
                prompt="What is 7 + 4?",
                options=["10", "11", "12", "9"],
                correct_answer="11",
                hint="Start at 7 and jump 4 steps forward.",
                explanation="7 + 4 = 11!",
                order=1,
            )
            Question.objects.create(
                quiz=add_quiz,
                question_type=Question.QuestionType.MCQ,
                prompt="You have 9 stickers and give 3 to a friend. How many are left?",
                options=["5", "6", "7", "4"],
                correct_answer="6",
                hint="Take away 3 from 9: 8, 7...",
                explanation="9 - 3 = 6 stickers left!",
                order=2,
            )

        story_quiz, _ = Quiz.objects.get_or_create(
            topic=jungle_topic,
            title="Jungle Story Check",
            defaults={"description": "Quick story comprehension!", "pass_score": 60, "xp_reward": 35, "coin_reward": 15, "status": ApprovalStatus.PUBLISHED},
        )
        if not story_quiz.questions.exists():
            Question.objects.create(
                quiz=story_quiz,
                question_type=Question.QuestionType.MCQ,
                prompt="Who did Leo share his berries with?",
                options=["Pip the Monkey", "A Tiger", "An Owl", "A Fish"],
                correct_answer="Pip the Monkey",
                hint="Look back at Chapter 2 in The Jungle Adventure.",
                explanation="Leo shared 4 sweet berries with Pip the Monkey!",
                order=1,
            )

        # 6. Rewards (Badges & Avatar Cosmetics)
        rewards_spec = [
            ("first-steps", "First Steps", "Complete your very first MindGrow learning quest!", RewardItem.RewardType.BADGE, 0, "👣", "bg-[#ebe8ff] text-[#6c5ce7]"),
            ("rising-star", "Math Genius", "Reach 100 XP through active learning!", RewardItem.RewardType.BADGE, 0, "123", "bg-[#fef3c7] text-[#d97706]"),
            ("dedicated-learner", "Science Star", "Complete 5 learning milestones!", RewardItem.RewardType.BADGE, 0, "🧪", "bg-[#dcfce7] text-[#16a34a]"),
            ("story-lover", "Story Lover", "Enjoy reading interactive adventures!", RewardItem.RewardType.BADGE, 0, "📖", "bg-[#ffe4e6] text-[#e11d48]"),
            ("astro-helmet", "Astro Explorer Outfit", "Space helmet cosmetic for your avatar", RewardItem.RewardType.AVATAR_ITEM, 40, "👩‍🚀", "bg-indigo-100 text-indigo-700"),
            ("golden-crown", "Star Learner Crown", "Shiny golden crown cosmetic", RewardItem.RewardType.AVATAR_ITEM, 60, "👑", "bg-amber-100 text-amber-700"),
            ("dino-cap", "Dino Buddy Cap", "Friendly green dino cap", RewardItem.RewardType.AVATAR_ITEM, 30, "🦕", "bg-emerald-100 text-emerald-700"),
        ]
        for slug, title, desc, rtype, cost, sym, col in rewards_spec:
            RewardItem.objects.get_or_create(
                slug=slug,
                defaults={"title": title, "description": desc, "reward_type": rtype, "coin_cost": cost, "icon_symbol": sym, "color_class": col},
            )

        # 7. Missions
        Mission.objects.get_or_create(
            slug="daily-lesson-explorer",
            defaults={
                "title": "Complete 2 learning activities today",
                "description": "Learn at your own pace—no penalty if you miss a day!",
                "cadence": Mission.Cadence.DAILY,
                "action_type": Mission.ActionType.COMPLETE_ACTIVITY,
                "target_count": 2,
                "xp_reward": 50,
                "coin_reward": 25,
            },
        )
        Mission.objects.get_or_create(
            slug="weekly-quiz-champ",
            defaults={
                "title": "Pass 2 quizzes this week",
                "description": "Practice and show what you learned!",
                "cadence": Mission.Cadence.WEEKLY,
                "action_type": Mission.ActionType.PASS_QUIZ,
                "target_count": 2,
                "xp_reward": 80,
                "coin_reward": 40,
            },
        )

        self.stdout.write(self.style.SUCCESS("MindGrow seed complete! Demo parent: parent@mindgrow.app / MindGrowParent!2026 (PIN: 1234)"))
