import re

from bs4 import BeautifulSoup
from django import template
from wagtail.rich_text import RichText

register = template.Library()
SECTION = re.compile(r"^(?:\d+[.)٫]|\.)\s+(.+)$")
ENTRY = re.compile(r"^(.+?)\s+\(([^()]+)\)$")


@register.filter
def experience_parts(value):
    """Recognize the numbered résumé in existing editor text and retain ordinary rich text."""
    nodes = BeautifulSoup(value.source, "html.parser").contents
    parts = []
    prose = []
    section = None

    def flush_prose():
        if prose:
            parts.append({"prose": RichText("".join(prose))})
            prose.clear()

    for node in nodes:
        if not str(node).strip():
            continue
        plain = getattr(node, "name", None) in {"p", "h2", "h3"}
        text = node.get_text().strip() if plain else ""
        heading = SECTION.fullmatch(text)
        if heading and not node.find():
            section = {"heading": heading[1], "entries": []}
            prose.append(str(node))
            continue
        entry = ENTRY.fullmatch(text) if section and node.name == "p" else None
        if entry:
            if not section["entries"]:
                prose.pop()  # The source heading is now represented by this section.
                flush_prose()
                parts.append(section)
            if node.find():
                section["entries"].append({"formatted": RichText(str(node))})
            else:
                section["entries"].append({"name": entry[1], "detail": entry[2]})
        else:
            section = None
            prose.append(str(node))
    flush_prose()
    return parts if any("entries" in part for part in parts) else [{"prose": value}]
