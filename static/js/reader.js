// The server renders the whole article. Only enhance articles with multiple sections.
(() => {
  const sheet = document.querySelector("[data-reader]");
  if (!sheet) return;
  const copy = sheet.querySelector(".reader-copy");
  // Editors may put headings inside a single rich-text block.
  for (const prose of copy.querySelectorAll(":scope > .prose-fa")) {
    if (!prose.querySelector(":scope > h2")) continue;
    let part = prose.cloneNode(false);
    for (const child of [...prose.childNodes]) {
      if (child.nodeName === "H2") {
        if (part.hasChildNodes()) prose.before(part);
        child.classList.add("text-heading");
        prose.before(child);
        part = prose.cloneNode(false);
      } else part.append(child);
    }
    prose.replaceWith(part);
  }
  const groups = [];
  let section = [];
  // A short opening paragraph belongs with the first heading.
  for (const block of [...copy.children]) {
    if (block.matches("h2") && section.some(node => node.matches("h2"))) {
      groups.push(section);
      section = [];
    }
    section.push(block);
  }
  groups.push(section);
  // Long, plain pasted articles often have only paragraph breaks. Keep lists,
  // links and inline styles intact, and never split an individual paragraph.
  if (groups.length === 1 && !copy.querySelector("h2") &&
      [...copy.children].every(node => node.matches(".prose-fa"))) {
    const paragraphs = [...copy.querySelectorAll(":scope > .prose-fa > *")];
    const text = node => node.textContent.replace(/\s/g, "");
    if (paragraphs.length >= 6 && paragraphs.every(node => node.matches("p")) &&
        paragraphs.map(text).join("") === text(copy) &&
        copy.textContent.length > 1200) {
      const count = Math.min(8, Math.floor(paragraphs.length / 3));
      groups.length = 0;
      for (let i = 0; i < count; i++) {
        const prose = document.createElement("div");
        prose.className = "prose-fa";
        const start = Math.floor(i * paragraphs.length / count);
        const end = Math.floor((i + 1) * paragraphs.length / count);
        prose.append(...paragraphs.slice(start, end));
        groups.push([prose]);
      }
      copy.replaceChildren();
    }
  }
  if (groups.length < 2 || groups.length > 10) return;

  const tools = sheet.querySelector(".reader-tools");
  const position = tools.querySelector(".reader-position");
  const mode = tools.querySelector(".reader-mode");
  const track = sheet.querySelector(".reader-track");
  const actions = sheet.querySelector(".reader-actions");
  const back = actions.querySelector("[data-back]");
  const forward = actions.querySelector("[data-forward]");
  const number = new Intl.NumberFormat("fa-IR");
  let current = 0;
  let full = false;
  const chapters = groups.map((nodes, i) => {
    const panel = document.createElement("section");
    const title = nodes.find(node => node.matches("h2"))?.textContent.trim() || "بخش " + number.format(i + 1);
    panel.setAttribute("aria-label", title);
    panel.tabIndex = -1;
    panel.append(...nodes);
    copy.append(panel);
    const tab = document.createElement("button");
    tab.type = "button";
    tab.title = title;
    tab.textContent = number.format(i + 1);
    tab.setAttribute("aria-label", number.format(i + 1) + "، " + title);
    tab.addEventListener("click", () => display(i, true));
    track.append(tab);
    return { panel, tab };
  });

  function display(index, navigate = false) {
    current = index;
    chapters.forEach(({ panel, tab }, i) => {
      panel.classList.toggle("reader-inactive", !full && i !== index);
      tab.setAttribute("aria-current", i === index ? "step" : "false");
      tab.classList.toggle("passed", i < index);
    });
    mode.textContent = full ? "مطالعهٔ بخش‌به‌بخش" : "نمایش متن کامل";
    position.textContent = full ? "متن کامل" : "بخش " + number.format(index + 1) + " از " + number.format(groups.length);
    actions.hidden = track.hidden = full;
    back.disabled = index === 0;
    forward.disabled = index === chapters.length - 1;
    if (!navigate) return;
    const target = chapters[index].panel;
    target.focus({ preventScroll: true });
    if (sheet.getBoundingClientRect().top < 98) sheet.scrollIntoView({ block: "start" });
  }
  back.addEventListener("click", () => display(current - 1, true));
  forward.addEventListener("click", () => display(current + 1, true));
  mode.addEventListener("click", () => {
    full = !full;
    display(current);
  });
  tools.hidden = false;
  display(0);
})();
