from django import forms
from django.core.exceptions import ValidationError
from .models import Product


class ProfileForm(forms.Form):
    name = forms.CharField(min_length=2, max_length=100)
    email = forms.EmailField(max_length=254)

    def clean_email(self):
        return self.cleaned_data["email"].lower()


class LoginForm(forms.Form):
    email = forms.EmailField()
    password = forms.CharField(max_length=72, strip=False)


def check_password_length(password):
    if len(password.encode("utf-8")) > 72:
        raise ValidationError("Пароль должен занимать не более 72 байт.")


class RegisterForm(ProfileForm):
    password = forms.CharField(min_length=8, max_length=72, strip=False, validators=[check_password_length])
    confirm_password = forms.CharField(min_length=8, max_length=72, strip=False)
    consent = forms.BooleanField()

    def clean(self):
        data = super().clean()
        if data.get("password") != data.get("confirm_password"):
            self.add_error("confirm_password", "Пароли не совпадают.")
        return data


class PasswordForm(forms.Form):
    old_password = forms.CharField(max_length=72, strip=False)
    password = forms.CharField(min_length=8, max_length=72, strip=False, validators=[check_password_length])
    confirm_password = forms.CharField(min_length=8, max_length=72, strip=False)

    def clean(self):
        data = super().clean()
        if data.get("password") != data.get("confirm_password"):
            self.add_error("confirm_password", "Пароли не совпадают.")
        return data


class FeedbackForm(forms.Form):
    subject = forms.CharField(min_length=2, max_length=150)
    message = forms.CharField(min_length=10, max_length=3000)
    rating = forms.IntegerField(min_value=1, max_value=5, required=False)
    consent = forms.BooleanField()


class SearchForm(forms.Form):
    q = forms.CharField(max_length=100, required=False)


class ProductForm(forms.ModelForm):
    image = forms.RegexField(regex=r"^assets/[\w-]+\.(webp|jpg|jpeg|png)$", max_length=255)

    class Meta:
        model = Product
        fields = ["category", "manufacturer_id", "name", "alias", "short_description", "description", "price",
                  "image", "available", "meta_keywords", "meta_description", "meta_title"]
