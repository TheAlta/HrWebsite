import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from wagtail.admin.rich_text import get_rich_text_editor_widget

from apps.content.models import HomePage


@pytest.mark.django_db
def test_homepage_editor_previews_and_publishes_sections_in_order(client):
    home = HomePage.objects.get()
    owner = get_user_model().objects.create_superuser("09121234567", "test-password")
    client.force_login(owner)
    preview_url = reverse("wagtailadmin_pages:preview_on_edit", args=[home.pk])
    edit_url = reverse("wagtailadmin_pages:edit", args=[home.pk])
    first = "بخش اول آزمایشی"
    second = "بخش دوم آزمایشی"
    text_widget = get_rich_text_editor_widget()
    data = {
        "title": home.title,
        "slug": home.slug,
        "body-count": "2",
        "body-0-type": "text",
        "body-0-deleted": "",
        "body-0-order": "0",
        "body-0-value-title": first,
        "body-0-value-body": text_widget.format_value("<p>متن بخش اول</p>"),
        "body-1-type": "text",
        "body-1-deleted": "",
        "body-1-order": "1",
        "body-1-value-title": second,
        "body-1-value-body": text_widget.format_value("<p>متن بخش دوم</p>"),
    }

    preview_state = client.post(preview_url, data)
    assert preview_state.json()["is_valid"]
    preview = client.get(preview_url, {"in_preview_panel": "true"})
    assert preview.status_code == 200
    assert preview.headers["X-Frame-Options"] == "SAMEORIGIN"
    html = preview.content.decode()
    assert "css-theme/tokens.css" in html
    assert html.index(first) < html.index(second)
    assert first not in client.get("/").content.decode()

    published = client.post(edit_url, {**data, "action-publish": "1"})
    assert published.status_code == 302
    html = client.get("/").content.decode()
    assert html.index(first) < html.index(second)
