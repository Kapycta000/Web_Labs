from django.db import models
from django.db.models import Q


class Category(models.Model):
    name = models.CharField(max_length=100)
    alias = models.SlugField(unique=True)

    class Meta:
        db_table = "categories"


class Product(models.Model):
    manufacturer_id = models.PositiveIntegerField(default=1)
    category = models.ForeignKey(Category, on_delete=models.PROTECT)
    name = models.CharField(max_length=255)
    alias = models.SlugField(max_length=255, unique=True)
    short_description = models.TextField()
    description = models.TextField()
    price = models.DecimalField(max_digits=12, decimal_places=2)
    image = models.CharField(max_length=255)
    available = models.BooleanField(default=True)
    meta_keywords = models.CharField(max_length=255, blank=True)
    meta_description = models.CharField(max_length=255, blank=True)
    meta_title = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = "products"
        constraints = [models.CheckConstraint(condition=Q(price__gte=0), name="product_price_positive")]


class ProductProperty(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="properties")
    property_name = models.CharField(max_length=255)
    property_value = models.CharField(max_length=255)
    property_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    class Meta:
        db_table = "product_properties"


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.CharField(max_length=255)
    title = models.CharField(max_length=255)

    class Meta:
        db_table = "product_images"


class User(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    password_hash = models.CharField(max_length=128)
    role = models.CharField(max_length=5, choices=[("user", "Пользователь"), ("admin", "Администратор")], default="user")
    created_at = models.DateTimeField(auto_now_add=True)
    last_login = models.DateTimeField(null=True)

    class Meta:
        db_table = "users"
        constraints = [models.CheckConstraint(condition=Q(role__in=["user", "admin"]), name="valid_user_role")]


class Feedback(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    subject = models.CharField(max_length=150)
    message = models.TextField()
    rating = models.PositiveSmallIntegerField(null=True, blank=True)
    status = models.CharField(max_length=15, choices=[
        ("new", "Новое"), ("in_progress", "В работе"), ("resolved", "Решено")], default="new")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "feedback"
        constraints = [
            models.CheckConstraint(condition=Q(rating__isnull=True) | Q(rating__range=(1, 5)), name="rating_range"),
            models.CheckConstraint(condition=Q(status__in=["new", "in_progress", "resolved"]), name="valid_feedback_status"),
        ]


class UserSession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    session_token = models.CharField(max_length=40, unique=True)
    ip_address = models.GenericIPAddressField(null=True)
    user_agent = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        db_table = "user_sessions"


class UserAction(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    action = models.CharField(max_length=100)
    page = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "user_actions"


class CartItem(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveSmallIntegerField()

    class Meta:
        db_table = "cart_items"
        constraints = [
            models.UniqueConstraint(fields=["user", "product"], name="unique_cart_product"),
            models.CheckConstraint(condition=Q(quantity__range=(1, 99)), name="cart_quantity_range"),
        ]


class Order(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    items = models.JSONField()
    total = models.DecimalField(max_digits=16, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "orders"
