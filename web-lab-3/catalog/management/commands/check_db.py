from django.core.management.base import BaseCommand, CommandError
from django.db import connection, DatabaseError


class Command(BaseCommand):
    help = "Проверяет соединение с PostgreSQL."

    def handle(self, *args, **options):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT current_database(), version()")
                database, version = cursor.fetchone()
        except DatabaseError as error:
            raise CommandError("Нет подключения к БД. Проверьте DB_HOST, DB_PORT, DB_NAME, DB_USER и DB_PASSWORD.") from error
        self.stdout.write(self.style.SUCCESS(f"Подключение установлено: {database} — {version}"))
