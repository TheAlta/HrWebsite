from urllib.parse import urlsplit

from django import template
from django.urls import reverse
from wagtail.admin.menu import SubmenuMenuItem, admin_menu

from apps.accounts.roles import FULL_ADMIN
from apps.core.text import to_fa_digits
from apps.dashboard import stats

register = template.Library()

SECTIONS = (
    ("سرنخ‌ها", "user", "leads:index"),
    ("جلسه‌ها", "date", "panel_bookings:index"),
    ("رویدادها", "group", "panel_registrations:index"),
    ("فروش", "list-ul", "panel_orders:index"),
    ("محتوا", "doc-full", "wagtailadmin_explore_root"),
    ("پیام‌ها", "mail", "notifications:index"),
)


def visible_paths(menu, request):
    for item in menu.menu_items_for_request(request):
        if isinstance(item, SubmenuMenuItem):
            yield from visible_paths(item.menu, request)
        else:
            yield urlsplit(str(item.url)).path


@register.inclusion_tag("panel/workspace_sidebar.html", takes_context=True)
def workspace_sidebar(context):
    request = context["request"]
    user = request.user
    home = reverse("wagtailadmin_home")
    paths = set(visible_paths(admin_menu, request))
    links = [{"label": "داشبورد", "icon": "home", "url": home, "active": request.path == home}]
    for label, icon, route in SECTIONS:
        url = reverse(route)
        if url not in paths:
            continue
        count = 0
        if route == "leads:index":
            count = stats.new_leads().count()
        elif route == "wagtailadmin_explore_root" and user.has_perm("content.view_comment"):
            count = stats.pending_comments().count()
        links.append(
            {
                "label": label,
                "icon": icon,
                "url": url,
                "active": request.path.startswith(url),
                "count": to_fa_digits(count) if count else "",
            }
        )
    name = user.get_full_name() or user.get_username()
    role = (
        FULL_ADMIN if user.is_superuser else "، ".join(user.groups.values_list("name", flat=True))
    )
    return {"display_name": name, "role": role, "links": links}
