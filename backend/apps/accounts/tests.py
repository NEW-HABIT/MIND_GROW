"""Phase 1 tests for auth, verifiable parental consent, least-privilege RBAC, and audit logging."""
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from apps.audit.models import AuditEvent
from .models import ChildProfile, User


class Phase1FoundationTests(APITestCase):
    def setUp(self):
        self.register_url = reverse("register-parent")
        self.login_url = reverse("login")
        self.children_url = reverse("children-list-create")
        self.audit_url = reverse("audit-list")
        self.verify_pin_url = reverse("verify-parent-pin")

    def _register_parent(self, email="parent1@example.com", pin="1234"):
        resp = self.client.post(
            self.register_url,
            {
                "email": email,
                "password": "StrongPassword!2026",
                "full_name": "Asha Sharma",
                "parent_pin": pin,
            },
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        return resp.data

    def test_health_endpoint(self):
        resp = self.client.get(reverse("health-check"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["status"], "ok")

    def test_parent_registration_consent_child_and_pin_flow(self):
        reg = self._register_parent()
        access = reg["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        # Verify PIN
        pin_ok = self.client.post(self.verify_pin_url, {"pin": "1234"}, format="json")
        self.assertEqual(pin_ok.status_code, status.HTTP_200_OK)
        self.assertTrue(pin_ok.data["verified"])

        pin_bad = self.client.post(self.verify_pin_url, {"pin": "9999"}, format="json")
        self.assertEqual(pin_bad.status_code, status.HTTP_403_FORBIDDEN)

        # Create child without consent -> cannot select child session
        child_no_consent = self.client.post(
            self.children_url,
            {"display_name": "Riya", "age_band": "early_5_7", "consent_accepted": False},
            format="json",
        )
        self.assertEqual(child_no_consent.status_code, status.HTTP_201_CREATED)
        child_id = child_no_consent.data["id"]

        select_blocked = self.client.post(reverse("children-select", kwargs={"id": child_id}))
        self.assertEqual(select_blocked.status_code, status.HTTP_403_FORBIDDEN)

        # Grant consent -> child session allowed
        grant = self.client.post(
            reverse("children-consent", kwargs={"id": child_id}),
            {"action": "grant"},
            format="json",
        )
        self.assertEqual(grant.status_code, status.HTTP_201_CREATED)
        self.assertEqual(grant.data["status"], "granted")

        select_ok = self.client.post(reverse("children-select", kwargs={"id": child_id}))
        self.assertEqual(select_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(select_ok.data["session_type"], "child")

        # Audit trail contains expected events
        audit_resp = self.client.get(self.audit_url)
        self.assertEqual(audit_resp.status_code, status.HTTP_200_OK)
        actions = {item["action"] for item in audit_resp.data}
        self.assertIn("parent.registered", actions)
        self.assertIn("child_profile.created", actions)
        self.assertIn("consent.granted", actions)
        self.assertIn("child_session.started", actions)
        self.assertIn("parent_pin.failed", actions)

    def test_least_privilege_child_session_and_cross_parent_isolation(self):
        parent1 = self._register_parent("p1@example.com")
        parent2 = self._register_parent("p2@example.com")

        # Parent 1 creates two children
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {parent1['tokens']['access']}")
        c1 = self.client.post(
            self.children_url,
            {"display_name": "Aarav", "age_band": "early_5_7", "consent_accepted": True},
            format="json",
        ).data
        c2 = self.client.post(
            self.children_url,
            {"display_name": "Maya", "age_band": "explorer_8_12", "consent_accepted": True},
            format="json",
        ).data

        # Parent 2 cannot view Parent 1's child
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {parent2['tokens']['access']}")
        cross_resp = self.client.get(reverse("children-detail", kwargs={"id": c1["id"]}))
        self.assertEqual(cross_resp.status_code, status.HTTP_404_NOT_FOUND)

        # Start scoped Child session for c1
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {parent1['tokens']['access']}")
        child_session = self.client.post(reverse("children-select", kwargs={"id": c1["id"]})).data
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {child_session['tokens']['access']}")

        # Child can read own profile
        own_resp = self.client.get(reverse("children-detail", kwargs={"id": c1["id"]}))
        self.assertEqual(own_resp.status_code, status.HTTP_200_OK)

        # Child list returns ONLY c1, never sibling c2
        list_resp = self.client.get(self.children_url)
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_resp.data), 1)
        self.assertEqual(list_resp.data[0]["id"], c1["id"])

        # Child CANNOT read sibling c2, edit own profile, create child, touch consent, verify PIN, or read audit
        self.assertEqual(
            self.client.get(reverse("children-detail", kwargs={"id": c2["id"]})).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.patch(
                reverse("children-detail", kwargs={"id": c1["id"]}),
                {"display_name": "Hacked"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                self.children_url,
                {"display_name": "NewKid", "consent_accepted": True},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                reverse("children-consent", kwargs={"id": c1["id"]}),
                {"action": "withdraw"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(self.verify_pin_url, {"pin": "1234"}, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.get(self.audit_url).status_code, status.HTTP_403_FORBIDDEN)

        # Parent withdraws consent -> child token immediately rejected
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {parent1['tokens']['access']}")
        self.client.post(
            reverse("children-consent", kwargs={"id": c1["id"]}),
            {"action": "withdraw"},
            format="json",
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {child_session['tokens']['access']}")
        revoked_resp = self.client.get(reverse("children-detail", kwargs={"id": c1["id"]}))
        self.assertEqual(revoked_resp.status_code, status.HTTP_401_UNAUTHORIZED)
