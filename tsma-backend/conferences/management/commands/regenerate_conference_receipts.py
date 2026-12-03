from django.core.management.base import BaseCommand, CommandError

from conferences.models import ConferenceRegistration, RegistrationBatchStatus
from conferences.services.receipt_generator import generate_e_receipt


class Command(BaseCommand):
    help = "Regenerate confirmed conference receipts with verification-page QR links."

    def add_arguments(self, parser):
        parser.add_argument(
            "--conference-slug",
            help="Regenerate receipts for one conference slug instead of all conferences.",
        )

    def handle(self, *args, **options):
        registrations = ConferenceRegistration.objects.filter(
            batch__status=RegistrationBatchStatus.CONFIRMED
        ).select_related("batch__conference", "ticket_type")
        if options["conference_slug"]:
            registrations = registrations.filter(
                batch__conference__slug=options["conference_slug"]
            )

        updated = 0
        for registration in registrations.iterator():
            try:
                generate_e_receipt(registration)
            except Exception as exc:
                raise CommandError(
                    f"Receipt regeneration failed for attendee {registration.pk}: {exc}"
                ) from exc
            updated += 1

        self.stdout.write(self.style.SUCCESS(f"Risiti zilizotengenezwa upya: {updated}"))
