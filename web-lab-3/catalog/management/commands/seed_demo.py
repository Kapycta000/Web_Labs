from pathlib import Path
from django.core.management.base import BaseCommand, CommandError
from django.conf import settings
from django.db import transaction
import bcrypt
from catalog.models import Category, Product, ProductImage, ProductProperty, User

PROJECTS = [
    ("architecture", "park-house", "Дом у парка", "Жилой дом с остеклённой верандой и садом.", "collection-1.webp", 85000),
    ("architecture", "city-pavilion", "Городской павильон", "Павильон для временных выставок.", "landing-grid-2.webp", 65000),
    ("architecture", "gran", "Культурный центр «Грань»", "Выставочные залы и открытый двор.", "showcase-detail-2.webp", 120000),
    ("interiors", "prosvet", "Галерея «Просвет»", "Пространство для выставок и лекций.", "landing-grid-1.webp", 43000),
    ("interiors", "polka", "Читальный зал «Полка»", "Читальный зал с тихими нишами.", "showcase-more-1.webp", 39000),
    ("interiors", "line", "Мастерская «Линия»", "Мастерская и переговорная для команды.", "showcase-pair-2.webp", 34000),
    ("urban", "exchange", "Амфитеатр «Обмен»", "Открытые ступени и площадка для встреч.", "projects-grid-2.webp", 75000),
    ("urban", "shadow", "Маршрут «Тень»", "Пешеходный маршрут с навесом.", "showcase-pair-1.webp", 49000),
    ("urban", "courtyard", "Внутренний двор", "Двор с деревьями, водой и дорожками.", "collection-2.webp", 57000),
]


class Command(BaseCommand):
    help = "Заполняет каталог и при необходимости создаёт администратора для демонстрации."

    def add_arguments(self, parser):
        parser.add_argument("--admin-email")
        parser.add_argument("--admin-password")

    @transaction.atomic
    def handle(self, *args, **options):
        for alias, name in [("architecture", "Архитектура"), ("interiors", "Интерьеры"), ("urban", "Городская среда")]:
            Category.objects.get_or_create(alias=alias, defaults={"name": name})
        for category, alias, name, description, image, price in PROJECTS:
            path = f"assets/{image}"
            if not (Path(settings.BASE_DIR) / "frontend" / path).is_file():
                raise CommandError(f"Нет изображения {path}")
            product, _ = Product.objects.get_or_create(alias=alias, defaults={
                "category": Category.objects.get(alias=category), "name": name, "short_description": description,
                "description": description + " Разработка концепции, эскиза и рекомендаций по реализации.",
                "price": price, "image": path, "meta_title": name, "meta_description": description,
                "meta_keywords": "проектирование, архитектура, Контур",
            })
            ProductProperty.objects.get_or_create(product=product, property_name="Этап", defaults={"property_value": "Концепция"})
            ProductImage.objects.get_or_create(product=product, image=path, defaults={"title": name})
        email, password = options["admin_email"], options["admin_password"]
        if email or password:
            if not email or not password or len(password) < 8 or len(password.encode()) > 72:
                raise CommandError("Укажите почту и пароль администратора от 8 символов, до 72 байт.")
            if User.objects.filter(email=email.lower()).exists():
                raise CommandError("Аккаунт с такой почтой уже существует.")
            User.objects.create(name="Администратор", email=email.lower(), role="admin",
                                password_hash=bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode())
        self.stdout.write(self.style.SUCCESS("Каталог Контур готов."))
