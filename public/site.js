(() => {
  "use strict";

  const root = document.documentElement;
  const key = "academic-website-theme";
  const buttons = [...document.querySelectorAll("[data-mode]")];
  const tabs = [...document.querySelectorAll(".academic-tab[data-tab]")];
  const panels = [...document.querySelectorAll("[data-panel]")];
  const valid = new Set(["home", "research", "software", "academic", "professional", "conferences", "stories", "cv"]);
  const routeBase = location.pathname.includes("/stories/") ? "../" : "./";

  tabs.forEach(tab => {
    tab.href = `${routeBase}index.html#${tab.dataset.tab}`;
  });
  const cvLink = document.querySelector('.academic-contact-icon[aria-label="Curriculum Vitae"]');
  if (cvLink) cvLink.href = `${routeBase}cv.html`;

  function applyTheme(mode, save = false) {
    const selected = mode === "dark" ? "dark" : "light";
    root.dataset.academicTheme = selected;
    root.dataset.bsTheme = selected;
    root.style.colorScheme = selected;
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === selected)));
    if (save) {
      try { localStorage.setItem(key, selected); } catch (_) {}
    }
  }

  let preferred = null;
  try { preferred = localStorage.getItem(key); } catch (_) {}
  applyTheme(preferred || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  buttons.forEach(button => button.addEventListener("click", () => applyTheme(button.dataset.mode, true)));

  function selectPanel(id, scroll = false) {
    if (!valid.has(id)) id = "home";
    panels.forEach(panel => {
      const active = panel.dataset.panel === id;
      panel.hidden = !active;
      panel.setAttribute("aria-hidden", String(!active));
    });
    tabs.forEach(tab => {
      const active = tab.dataset.tab === id;
      tab.classList.toggle("is-active", active);
      if (active) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
    if (scroll) window.scrollTo({ top: 0, behavior: "auto" });
  }

  function syncPanel() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (panels.length) selectPanel(valid.has(id) ? id : "home");
    else {
      const current = location.pathname.split("/").pop() || "index.html";
      const map = { "index.html": "home", "research.html": "research", "software.html": "software", "academic.html": "academic", "professional-cv.html": "professional", "conferences.html": "conferences", "stories.html": "stories", "cv.html": "cv" };
      tabs.forEach(tab => {
        const active = tab.dataset.tab === map[current];
        tab.classList.toggle("is-active", active);
        if (active) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");
      });
    }
  }

  tabs.forEach(tab => tab.addEventListener("click", event => {
    if (!panels.length || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const id = tab.dataset.tab;
    if (location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
    selectPanel(id, true);
  }));
  addEventListener("hashchange", syncPanel);
  addEventListener("popstate", syncPanel);
  syncPanel();

  // Keep the editorial tools derived from the same Quarto listing as the archive.
  function addStoryTools() {
    const main = document.querySelector("main.content");
    const title = main?.querySelector("h1");
    const cover = main?.querySelector("figure.story-cover");
    if (!main || !title || !cover || !location.pathname.includes("/stories/")) return;

    const prose = [...main.querySelectorAll("p")]
      .filter(p => !p.closest("figure, .meta, .story-tools, .story-navigation"));
    const words = prose.map(p => p.textContent.trim()).join(" ").split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 220));
    const meta = document.createElement("p");
    meta.className = "story-reading-time";
    meta.textContent = `${minutes} min read`;
    title.after(meta);

    const controls = document.createElement("div");
    controls.className = "story-tools";
    controls.setAttribute("aria-label", "Story actions");
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "story-tool-button";
    copy.textContent = "Copy link";
    copy.setAttribute("aria-label", `Copy link to ${title.textContent.trim()}`);
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        copy.textContent = "Link copied";
        setTimeout(() => { copy.textContent = "Copy link"; }, 1800);
      } catch (_) {
        copy.textContent = "Select the page address to copy";
      }
    });
    controls.append(copy);
    if (navigator.share) {
      const share = document.createElement("button");
      share.type = "button";
      share.className = "story-tool-button";
      share.textContent = "Share";
      share.setAttribute("aria-label", `Share ${title.textContent.trim()}`);
      share.addEventListener("click", () => navigator.share({ title: title.textContent.trim(), url: location.href }).catch(() => {}));
      controls.append(share);
    }
    meta.after(controls);

    const progress = document.createElement("div");
    progress.className = "story-progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", "Reading progress");
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", "100");
    progress.setAttribute("aria-valuenow", "0");
    progress.innerHTML = '<span></span>';
    document.body.append(progress);
    let scheduled = false;
    addEventListener("scroll", () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        const range = document.documentElement.scrollHeight - innerHeight;
        const value = range > 0 ? Math.min(100, Math.max(0, Math.round(scrollY / range * 100))) : 100;
        progress.style.setProperty("--reading-progress", `${value}%`);
        progress.setAttribute("aria-valuenow", String(value));
        scheduled = false;
      });
    }, { passive: true });

    fetch(`${routeBase}stories.html`).then(response => response.ok ? response.text() : "")
      .then(markup => {
        if (!markup) return;
        const page = new DOMParser().parseFromString(markup, "text/html");
        const listingUrl = new URL(`${routeBase}stories.html`, location.href);
        const entries = [...page.querySelectorAll(".quarto-grid-item")].map(card => {
          const link = card.closest("a.quarto-grid-link");
          if (!link) return null;
          const raw = card.closest("[data-listing-date-sort]")?.getAttribute("data-listing-date-sort") || "";
          const date = new Date(/^\d{10,13}$/.test(raw) ? Number(raw) : raw);
          const categories = [...card.querySelectorAll(".listing-category, .listing-categories a, .listing-categories span")].map(x => x.textContent.trim()).filter(Boolean);
          const encoded = card.closest("[data-categories]")?.getAttribute("data-categories");
          if (!categories.length && encoded) {
            try { categories.push(...decodeURIComponent(atob(encoded)).split(",")); } catch (_) {}
          }
          return { href: new URL(link.getAttribute("href"), listingUrl).pathname, title: card.querySelector(".listing-title")?.textContent.trim() || link.textContent.trim(), categories, year: Number.isNaN(date.getTime()) ? "" : String(date.getFullYear()) };
        }).filter(Boolean);
        const current = location.pathname.replace(/\/$/, "");
        const index = entries.findIndex(item => item.href.replace(/\/$/, "") === current);
        if (index < 0) return;

        const nav = document.createElement("nav");
        nav.className = "story-navigation";
        nav.setAttribute("aria-label", "Story navigation");
        const previous = entries[index - 1];
        const next = entries[index + 1];
        [[previous, "← Previous"], [next, "Next →"]].forEach(([item, label]) => {
          if (!item) return;
          const a = document.createElement("a");
          a.href = new URL(item.href, location.href).pathname;
          a.innerHTML = `<span>${label}</span><strong>${escapeText(item.title)}</strong>`;
          nav.append(a);
        });

        const related = entries.filter((item, i) => i !== index && item.categories.some(category => entries[index].categories.includes(category))).slice(0, 3);
        if (related.length) {
          const section = document.createElement("section");
          section.className = "related-stories";
          const heading = document.createElement("h2");
          heading.textContent = "Related writing";
          section.append(heading);
          const list = document.createElement("ul");
          related.forEach(item => {
            const li = document.createElement("li");
            const a = document.createElement("a");
            a.href = new URL(item.href, location.href).pathname;
            a.textContent = item.title;
            li.append(a); list.append(li);
          });
          section.append(list);
          main.append(section);
        }
        if (nav.childElementCount) main.append(nav);
      }).catch(() => {});

    function escapeText(value) {
      const node = document.createElement("span");
      node.textContent = value;
      return node.innerHTML;
    }
  }

  function groupStoryArchive() {
    const grid = document.querySelector(".quarto-listing-container-grid .list.grid");
    if (!grid || !location.pathname.endsWith("stories.html")) return;
    const search = document.querySelector("#listing-listing .quarto-listing-filter input");
    if (search) { search.placeholder = "Search stories"; search.setAttribute("aria-label", "Search stories"); }
    let previousYear = "";
    [...grid.children].forEach(item => {
      const raw = item.getAttribute("data-listing-date-sort");
      const date = raw ? new Date(/^\d{10,13}$/.test(raw) ? Number(raw) : raw) : null;
      const year = date && !Number.isNaN(date.getTime()) ? String(date.getFullYear()) : "";
      if (year && year !== previousYear) {
        const heading = document.createElement("h2");
        heading.className = "story-archive-year";
        heading.textContent = year;
        heading.setAttribute("aria-label", `Stories from ${year}`);
        grid.insertBefore(heading, item);
        previousYear = year;
      }
    });
    const updateYears = () => {
      let header = null;
      let hasVisibleStory = false;
      [...grid.children].forEach(item => {
        if (item.classList.contains("story-archive-year")) {
          if (header) header.hidden = !hasVisibleStory;
          header = item;
          hasVisibleStory = false;
        } else if (header && item.offsetParent !== null) hasVisibleStory = true;
      });
      if (header) header.hidden = !hasVisibleStory;
    };
    updateYears();
    new MutationObserver(updateYears).observe(grid, { subtree: true, attributes: true, attributeFilter: ["style"] });
  }

  addStoryTools();
  groupStoryArchive();
})();
