import json
from functools import wraps
from pathlib import Path
import bcrypt
from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.http import FileResponse, JsonResponse, HttpResponseRedirect
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from .forms import FeedbackForm, LoginForm, PasswordForm, ProductForm, ProfileForm, RegisterForm, SearchForm
from .models import CartItem, Category, Feedback, Order, Product, User, UserAction, UserSession


class ApiError(Exception):
    def __init__(self, message, status=400, errors=None):
        self.message, self.status, self.errors = message, status, errors


def api(methods, auth=False, admin=False):
    def decorate(view):
        @wraps(view)
        def wrapped(request, *args, **kwargs):
            try:
                if request.method not in methods:
                    raise ApiError("Метод не поддерживается.", 405)
                user_id = request.session.get("user_id")
                request.user = User.objects.filter(pk=user_id).first() if user_id else None
                if auth and not request.user:
                    raise ApiError("Войдите в личный кабинет.", 401)
                if admin and (not request.user or request.user.role != "admin"):
                    raise ApiError("Требуются права администратора.", 403)
                request.data = {}
                if request.method in ("POST", "PUT"):
                    try:
                        request.data = json.loads(request.body)
                    except (ValueError, UnicodeDecodeError):
                        raise ApiError("Некорректный JSON.")
                    if not isinstance(request.data, dict):
                        raise ApiError("Ожидается объект JSON.")
                return view(request, *args, **kwargs)
            except ApiError as error:
                return JsonResponse({"error": error.message, "fields": error.errors or {}}, status=error.status)
            except (Product.DoesNotExist, User.DoesNotExist, Feedback.DoesNotExist):
                return JsonResponse({"error": "Запись не найдена."}, status=404)
            except IntegrityError:
                return JsonResponse({"error": "Запись уже существует или связана с другими данными."}, status=409)
        return wrapped
    return decorate


def validated(form_class, data, **kwargs):
    form = form_class(data, **kwargs)
    if not form.is_valid():
        raise ApiError("Проверьте заполнение полей.", errors={key: list(value) for key, value in form.errors.items()})
    return form


def password_hash(password):
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def password_matches(password, hashed):
    return len(password.encode()) <= 72 and bcrypt.checkpw(password.encode(), hashed.encode())


def log_action(user, action, page):
    if user:
        UserAction.objects.create(user=user, action=action, page=page)


def serialize_user(user):
    if not user:
        return None
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role,
            "created_at": user.created_at, "last_login": user.last_login}


def product_data(product, detailed=False):
    data = {"id": product.id, "name": product.name, "category": product.category_id,
            "category_name": product.category.name, "category_alias": product.category.alias,
            "price": str(product.price), "image": product.image, "alias": product.alias,
            "short_description": product.short_description, "description": product.description,
            "available": product.available, "manufacturer_id": product.manufacturer_id,
            "meta_keywords": product.meta_keywords, "meta_description": product.meta_description, "meta_title": product.meta_title}
    if detailed:
        data["properties"] = list(product.properties.values("property_name", "property_value", "property_price"))
        data["images"] = list(product.images.values("image", "title"))
    return data


def cart_data(user):
    return {str(item.product_id): item.quantity for item in CartItem.objects.filter(user=user, product__available=True)}


def session_history(request, key, value, limit=5):
    items = request.session.get(key, [])
    request.session[key] = [item for item in items if item != value][-limit + 1:] + [value]


@ensure_csrf_cookie
def page(request, filename="index.html"):
    if filename in ("account.html", "admin.html"):
        user = User.objects.filter(pk=request.session.get("user_id")).first()
        if not user:
            return HttpResponseRedirect("/contacts.html#login")
        if filename == "admin.html" and user.role != "admin":
            return HttpResponseRedirect("/account.html")
    return FileResponse((Path(settings.BASE_DIR) / "frontend" / filename).open("rb"), content_type="text/html; charset=utf-8")


@ensure_csrf_cookie
@api(["GET"])
def session_info(request):
    return JsonResponse({"user": serialize_user(request.user),
                         "last_viewed": request.session.get("last_viewed", []),
                         "search_history": request.session.get("search_history", []),
                         "cart": cart_data(request.user) if request.user else request.session.get("cart", {})})


@api(["POST"])
def register(request):
    data = validated(RegisterForm, request.data).cleaned_data
    user = User.objects.create(name=data["name"], email=data["email"], password_hash=password_hash(data["password"]))
    log_action(user, "Регистрация", "contacts.html")
    return JsonResponse({"message": "Регистрация завершена. Войдите в аккаунт."}, status=201)


@api(["POST"])
def login(request):
    data = validated(LoginForm, request.data).cleaned_data
    user = User.objects.filter(email=data["email"].lower()).first()
    if not user or not password_matches(data["password"], user.password_hash):
        raise ApiError("Неверная почта или пароль.", 401)
    if request.session.session_key:
        UserSession.objects.filter(session_token=request.session.session_key).delete()
    request.session.cycle_key()
    request.session["user_id"] = user.id
    request.session["role"] = user.role
    request.session["cart"] = cart_data(user)
    request.session.set_expiry(60 * 60 * 24)
    UserSession.objects.filter(expires_at__lt=timezone.now()).delete()
    UserSession.objects.create(user=user, session_token=request.session.session_key,
        ip_address=request.META.get("REMOTE_ADDR"), user_agent=request.META.get("HTTP_USER_AGENT", "")[:1000],
        expires_at=request.session.get_expiry_date())
    user.last_login = timezone.now()
    user.save(update_fields=["last_login"])
    log_action(user, "Вход", "contacts.html")
    return JsonResponse({"user": serialize_user(user), "cart": cart_data(user)})


@api(["POST"], auth=True)
def logout(request):
    log_action(request.user, "Выход", "account.html")
    UserSession.objects.filter(session_token=request.session.session_key).delete()
    request.session.flush()
    return JsonResponse({"message": "Вы вышли из аккаунта."})


@api(["GET", "PUT"], auth=True)
def profile(request):
    if request.method == "PUT":
        data = validated(ProfileForm, request.data).cleaned_data
        request.user.name, request.user.email = data["name"], data["email"]
        request.user.save(update_fields=["name", "email"])
        log_action(request.user, "Изменение профиля", "account.html")
    return JsonResponse(serialize_user(request.user))


@api(["POST"], auth=True)
def change_password(request):
    data = validated(PasswordForm, request.data).cleaned_data
    if not password_matches(data["old_password"], request.user.password_hash):
        raise ApiError("Неверный старый пароль.")
    request.user.password_hash = password_hash(data["password"])
    request.user.save(update_fields=["password_hash"])
    other_sessions = UserSession.objects.filter(user=request.user).exclude(session_token=request.session.session_key)
    from django.contrib.sessions.models import Session
    Session.objects.filter(session_key__in=other_sessions.values("session_token")).delete()
    other_sessions.delete()
    log_action(request.user, "Смена пароля", "account.html")
    return JsonResponse({"message": "Пароль изменён."})


@api(["GET", "POST"], auth=True)
def feedback(request):
    if request.method == "POST":
        data = validated(FeedbackForm, request.data).cleaned_data
        Feedback.objects.create(user=request.user, subject=data["subject"], message=data["message"], rating=data["rating"])
        log_action(request.user, "Отправка обращения", "contacts.html")
        return JsonResponse({"message": "Обращение сохранено."}, status=201)
    return JsonResponse({"items": list(Feedback.objects.filter(user=request.user).order_by("-created_at").values(
        "id", "subject", "message", "rating", "status", "created_at"))})


@api(["GET"])
def search(request):
    query = validated(SearchForm, request.GET).cleaned_data["q"]
    products = Product.objects.select_related("category").filter(available=True)
    if query:
        products = products.filter(Q(name__icontains=query) | Q(description__icontains=query) | Q(short_description__icontains=query))
        session_history(request, "search_history", query, 10)
    return JsonResponse({"items": [product_data(product) for product in products.order_by("category_id", "id")]})


@api(["GET"])
def product_detail(request, product_id):
    product = Product.objects.select_related("category").get(pk=product_id, available=True)
    session_history(request, "last_viewed", product.name)
    log_action(request.user, "Просмотр услуги", product.alias)
    return JsonResponse(product_data(product, detailed=True))


@api(["GET"], auth=True)
def actions(request):
    items = UserAction.objects.filter(user=request.user).order_by("-created_at").values("action", "page", "created_at")[:50]
    return JsonResponse({"items": list(items)})


def validate_cart(data):
    items = data.get("items")
    if not isinstance(items, dict) or len(items) > 100:
        raise ApiError("Некорректная корзина.")
    valid_items = {}
    for key, quantity in items.items():
        if not key.isdecimal() or len(key) > 10 or type(quantity) is not int or not 1 <= quantity <= 99:
            raise ApiError("Количество должно быть от 1 до 99.")
        valid_items[int(key)] = quantity
    available = Product.objects.filter(id__in=valid_items, available=True).in_bulk()
    if len(available) != len(valid_items):
        raise ApiError("Часть услуг недоступна. Обновите каталог.")
    return valid_items


@api(["GET", "PUT"])
def cart(request):
    if request.method == "PUT":
        items = validate_cart(request.data)
        if request.user:
            with transaction.atomic():
                User.objects.select_for_update().get(pk=request.user.id)
                CartItem.objects.filter(user=request.user).delete()
                CartItem.objects.bulk_create([CartItem(user=request.user, product_id=pk, quantity=qty) for pk, qty in items.items()])
        request.session["cart"] = {str(key): value for key, value in items.items()}
    return JsonResponse({"items": cart_data(request.user) if request.user else request.session.get("cart", {})})


@api(["GET", "POST"], auth=True)
def orders(request):
    if request.method == "POST":
        with transaction.atomic():
            User.objects.select_for_update().get(pk=request.user.id)
            items = list(CartItem.objects.filter(user=request.user).select_related("product"))
            if not items or any(not item.product.available for item in items):
                raise ApiError("Корзина пуста или содержит недоступные услуги.")
            total = sum(item.product.price * item.quantity for item in items)
            Order.objects.create(user=request.user, total=total, items=[
                {"name": item.product.name, "price": str(item.product.price), "quantity": item.quantity} for item in items])
            CartItem.objects.filter(user=request.user).delete()
            request.session["cart"] = {}
            log_action(request.user, "Оформление заказа", "cart.html")
        return JsonResponse({"message": "Заказ оформлен."}, status=201)
    return JsonResponse({"items": list(Order.objects.filter(user=request.user).order_by("-created_at").values("id", "total", "items", "created_at"))})


@api(["GET", "POST"], auth=True, admin=True)
def admin_products(request):
    if request.method == "POST":
        product = validated(ProductForm, request.data).save()
        return JsonResponse(product_data(product), status=201)
    allowed = {"name": "name", "price": "price", "-price": "-price", "category": "category__name", "-id": "-id"}
    sort = allowed.get(request.GET.get("sort"), "name")
    products = Product.objects.select_related("category").order_by(sort, "id")
    return JsonResponse({"items": [product_data(item) for item in products],
                         "categories": list(Category.objects.values("id", "name"))})


@api(["PUT", "DELETE"], auth=True, admin=True)
def admin_product(request, product_id):
    product = Product.objects.get(pk=product_id)
    if request.method == "DELETE":
        product.delete()
        return JsonResponse({"message": "Услуга удалена."})
    product = validated(ProductForm, request.data, instance=product).save()
    return JsonResponse(product_data(product))


@api(["GET"], auth=True, admin=True)
def admin_users(request):
    return JsonResponse({"items": [serialize_user(user) for user in User.objects.order_by("id")]})


@api(["PUT", "DELETE"], auth=True, admin=True)
def admin_user(request, user_id):
    user = User.objects.get(pk=user_id)
    if user.id == request.user.id:
        raise ApiError("Нельзя изменить роль или удалить текущего администратора.")
    if request.method == "DELETE":
        user.delete()
        return JsonResponse({"message": "Пользователь удалён."})
    role = request.data.get("role")
    if role not in ("user", "admin"):
        raise ApiError("Недопустимая роль.")
    user.role = role
    user.save(update_fields=["role"])
    return JsonResponse(serialize_user(user))


@api(["GET"], auth=True, admin=True)
def admin_feedback(request):
    return JsonResponse({"items": list(Feedback.objects.order_by("-created_at").values(
        "id", "user__email", "subject", "message", "rating", "status", "created_at"))})


@api(["PUT", "DELETE"], auth=True, admin=True)
def admin_feedback_item(request, feedback_id):
    item = Feedback.objects.get(pk=feedback_id)
    if request.method == "DELETE":
        item.delete()
        return JsonResponse({"message": "Обращение удалено."})
    status = request.data.get("status")
    if status not in ("new", "in_progress", "resolved"):
        raise ApiError("Недопустимый статус.")
    item.status = status
    item.save(update_fields=["status"])
    return JsonResponse({"message": "Статус обновлён."})
