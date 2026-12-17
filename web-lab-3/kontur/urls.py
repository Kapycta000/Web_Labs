from django.contrib.staticfiles.views import serve
from django.urls import path, re_path
from catalog import views

urlpatterns = [path("", views.page)]
for filename in ("index.html", "projects.html", "about.html", "contacts.html", "account.html", "cart.html", "admin.html", "privacy.html"):
    urlpatterns.append(path(filename, views.page, {"filename": filename}))

urlpatterns += [
    path("api/session", views.session_info), path("api/register", views.register),
    path("api/login", views.login), path("api/logout", views.logout),
    path("api/profile", views.profile), path("api/password", views.change_password),
    path("api/feedback", views.feedback), path("api/search", views.search),
    path("api/products/<int:product_id>", views.product_detail),
    path("api/actions", views.actions), path("api/cart", views.cart), path("api/orders", views.orders),
    path("api/admin/products", views.admin_products), path("api/admin/products/<int:product_id>", views.admin_product),
    path("api/admin/users", views.admin_users), path("api/admin/users/<int:user_id>", views.admin_user),
    path("api/admin/feedback", views.admin_feedback), path("api/admin/feedback/<int:feedback_id>", views.admin_feedback_item),
    re_path(r"^(?P<path>assets/[\w.-]+|styles\.css|backend\.css|script\.js|app\.js|admin\.js|privacy\.txt)$", serve),
]
