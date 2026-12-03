import uuid
from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import User
from accounts.serializers import CustomTokenObtainPairSerializer
from conferences.models import (
    Conference,
    ConferenceRegistration,
    ConferenceRegistrationBatch,
    ConferenceTicketType,
    RegistrationBatchStatus,
)


def staff_client(user):
    token = CustomTokenObtainPairSerializer.get_token(user)
    token["editor_mfa"] = True
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {str(token.access_token)}")
    return client


@override_settings(SECURE_SSL_REDIRECT=False)
class ConferenceTicketVerificationTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.member = user_model.objects.create_user(
            email="attendee@example.com",
            password="test-password-1",
            first_name="Test",
            last_name="Attendee",
        )
        self.accountant = user_model.objects.create_user(
            email="accountant@example.com",
            password="test-password-1",
            first_name="Test",
            last_name="Accountant",
            role=User.Role.ACCOUNTANT,
        )
        self.conference = Conference.objects.create(
            title="TSMA Annual Conference",
            description="Annual conference",
            venue_name="Conference Hall",
            city="Dar es Salaam",
            start_date=date(2026, 6, 1),
            end_date=date(2026, 6, 2),
        )
        self.ticket_type = ConferenceTicketType.objects.create(
            conference=self.conference,
            name="General",
            price=Decimal("50000.00"),
        )
        self.registration = self.make_registration()

    def make_registration(self, status=RegistrationBatchStatus.CONFIRMED, **attendee_fields):
        batch = ConferenceRegistrationBatch.objects.create(
            conference=self.conference,
            registered_by=self.member,
            is_self_registration=False,
            organization_name="Test organization",
            status=status,
        )
        return ConferenceRegistration.objects.create(
            batch=batch,
            ticket_type=self.ticket_type,
            full_name="Test Attendee",
            email="attendee@example.com",
            **attendee_fields,
        )

    def test_public_verification_returns_ticket_details_without_contact_info(self):
        response = APIClient().get(
            f"/api/conferences/verify/{self.registration.verification_code}/"
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["valid"])
        self.assertEqual(response.data["full_name"], "Test Attendee")
        self.assertEqual(response.data["conference_title"], self.conference.title)
        self.assertNotIn("email", response.data)
        self.assertNotIn("phone_number", response.data)

    def test_unknown_code_is_not_found(self):
        response = APIClient().get(f"/api/conferences/verify/{uuid.uuid4()}/")

        self.assertEqual(response.status_code, 404)

    def test_unpaid_ticket_is_invalid_and_cannot_check_in(self):
        registration = self.make_registration(status=RegistrationBatchStatus.PENDING_PAYMENT)
        response = APIClient().get(
            f"/api/conferences/verify/{registration.verification_code}/"
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["valid"])

        response = staff_client(self.accountant).post(
            "/api/conferences/check-in/",
            {
                "verification_code": str(registration.verification_code),
                "manual_id": "TSMA-UNPAID-001",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        registration.refresh_from_db()
        self.assertFalse(registration.checked_in)

    def test_check_in_records_manual_id_and_blocks_reuse(self):
        client = staff_client(self.accountant)
        payload = {
            "verification_code": str(self.registration.verification_code),
            "manual_id": "tsma-2026-001",
        }

        response = client.post("/api/conferences/check-in/", payload, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["attendee"]["manual_id"], "TSMA-2026-001")
        self.registration.refresh_from_db()
        self.assertTrue(self.registration.checked_in)
        self.assertEqual(self.registration.manual_id, "TSMA-2026-001")

        duplicate = client.post("/api/conferences/check-in/", payload, format="json")
        self.assertEqual(duplicate.status_code, 409)

    def test_manual_id_cannot_be_assigned_to_two_attendees(self):
        existing = self.make_registration(manual_id="TSMA-2026-002")
        pending = self.make_registration()
        client = staff_client(self.accountant)

        response = client.post(
            "/api/conferences/check-in/",
            {
                "verification_code": str(pending.verification_code),
                "manual_id": existing.manual_id.lower(),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)
        pending.refresh_from_db()
        self.assertFalse(pending.checked_in)
