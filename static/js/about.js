(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches) return;

  // Reveal the original text in place so links, selection and line breaks stay intact.
  const intro = document.querySelector("[data-about-intro]");
  if (intro && window.CSS?.highlights && window.Highlight) {
    const walker = document.createTreeWalker(intro, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let length = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.length) continue;
      nodes.push(node);
      length += node.length;
    }
    if (nodes.length && length) {
      const range = document.createRange();
      range.selectNodeContents(intro);
      CSS.highlights.set("about-untyped", new Highlight(range));
      const start = performance.now();
      const duration = Math.min(2800, length * 27);
      let index = 0;
      let offset = 0;
      let frame;
      function finish() {
        cancelAnimationFrame(frame);
        CSS.highlights.delete("about-untyped");
        intro.removeEventListener("focusin", finish);
        intro.removeEventListener("pointerdown", finish);
        reducedMotion.removeEventListener("change", finish);
      }
      function type(now) {
        const shown = Math.max(0, Math.floor(length * (now - start) / duration));
        if (shown >= length) return finish();
        while (shown >= offset + nodes[index].length) offset += nodes[index++].length;
        range.setStart(nodes[index], shown - offset);
        frame = requestAnimationFrame(type);
      }
      intro.addEventListener("focusin", finish);
      intro.addEventListener("pointerdown", finish);
      reducedMotion.addEventListener("change", finish);
      frame = requestAnimationFrame(type);
    }
  }

  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;
  const cards = document.querySelectorAll(".about-work-card");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!reducedMotion.matches) {
        entry.target.animate(
          [{ opacity: 0.35, transform: "translateY(9px)" }, { opacity: 1, transform: "none" }],
          { duration: 320, easing: "ease-out" }
        );
      }
    }
  }, { threshold: 0.08 });
  cards.forEach(card => observer.observe(card));
})();
