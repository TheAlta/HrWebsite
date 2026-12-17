from wagtail.rich_text import RichText

from apps.content.templatetags.about_tags import experience_parts


def test_existing_experience_preserves_groups_and_surrounding_editor_content():
    parts = experience_parts(
        RichText(
            "<p><b>Bio</b></p><p>. Consulting</p><p>Company (TSJ) (Advisor)</p>"
            '<p>۲. Teaching</p><p><a href="/work/">College</a> (Teacher)</p>'
            "<p>Afterword</p>"
        )
    )
    assert parts[0]["prose"].source == "<p><b>Bio</b></p>"
    assert parts[1] == {
        "heading": "Consulting",
        "entries": [{"name": "Company (TSJ)", "detail": "Advisor"}],
    }
    assert parts[2]["heading"] == "Teaching"
    assert 'href="/work/"' in parts[2]["entries"][0]["formatted"].source
    assert parts[3]["prose"].source == "<p>Afterword</p>"


def test_ordinary_about_text_passes_through_unchanged():
    value = RichText("<p>1. A heading</p><p>A story with no résumé entries.</p>")
    assert experience_parts(value) == [{"prose": value}]
