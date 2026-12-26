import { matchesDuration } from "./duration.js";

const page = document.querySelector("[data-catalog-page]");

if (page) {
  const cards = [...page.querySelectorAll("[data-recipe-card]")];
  const letterButtons = [...page.querySelectorAll("[data-alphabet-letter]")];
  const emptyState = page.querySelector("[data-catalog-empty]");
  const status = page.querySelector("[data-catalog-status]");
  const durationFilter = page.querySelector("[data-catalog-duration]");
  const previousButton = page.querySelector("[data-catalog-previous]");
  const nextButton = page.querySelector("[data-catalog-next]");
  const pageNumber = page.querySelector("[data-catalog-page-number]");
  const pagination = page.querySelector("[data-catalog-pagination]");
  const pageSize = 20;
  let activeLetter = "";
  let currentPage = 1;

  const firstLetter = (title) => title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toUpperCase()
    .replace(/^[^A-Z]+/, "")
    .charAt(0);

  const updateUrl = (replace) => {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    for (const [name, value] of [
      ["lettre", activeLetter],
      ["duree", durationFilter.value],
      ["page", currentPage > 1 ? currentPage : ""],
    ]) {
      if (value) params.set(name, value);
      else params.delete(name);
    }

    if (url.href === window.location.href) return;
    if (replace) history.replaceState(history.state, "", url);
    else history.pushState(null, "", url);
  };

  const goToPage = (number) => {
    currentPage = number;
    applyFilter();
  };

  // Keep the same buttons so keyboard focus survives a page change.
  const pageButtons = Array.from({ length: Math.ceil(cards.length / pageSize) }, (_, index) => {
    const number = index + 1;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "catalog-page-button";
    button.textContent = number;
    button.setAttribute("aria-label", `Aller à la page ${number}`);
    button.addEventListener("click", () => goToPage(number));
    return button;
  });
  pageNumber.append(...pageButtons);

  // The list can grow again after pagination when recipe titles rewrap.
  const catalogResize = new ResizeObserver(() => {
    const focused = pagination.querySelector(":focus-visible");
    focused?.scrollIntoView({ block: "nearest", behavior: "instant" });
  });
  catalogResize.observe(page);

  const applyFilter = ({ replace = false } = {}) => {
    const visibleCards = cards.filter((card) => {
      return (!activeLetter || firstLetter(card.dataset.title || "") === activeLetter)
        && matchesDuration(card.dataset, durationFilter.value);
    });

    const pageCount = Math.ceil(visibleCards.length / pageSize);
    currentPage = Math.min(currentPage, pageCount || 1);
    const pageCards = visibleCards.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    cards.forEach((card) => {
      card.hidden = !pageCards.includes(card);
    });

    letterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.alphabetLetter === activeLetter));
    });

    const count = visibleCards.length;
    status.textContent = `${count} recette${count > 1 ? "s" : ""} trouvée${count > 1 ? "s" : ""}`;
    emptyState.hidden = count !== 0;
    const focused = pagination.querySelector(":focus");
    pagination.hidden = count === 0;
    previousButton.disabled = currentPage === 1;
    nextButton.disabled = currentPage >= pageCount;
    pageButtons.forEach((button, index) => {
      const number = index + 1;
      button.hidden = number > pageCount;
      if (number === currentPage) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });
    if (focused && (pagination.hidden || focused.disabled || focused.hidden)) {
      const target = pagination.hidden ? durationFilter : pageButtons[currentPage - 1];
      target.focus();
    }
    updateUrl(replace);
  };

  const restoreCatalog = () => {
    const params = new URLSearchParams(window.location.search);
    const letter = params.get("lettre")?.toUpperCase();
    activeLetter = letterButtons.some((button) => button.dataset.alphabetLetter === letter) ? letter : "";
    durationFilter.value = params.get("duree") ?? "";
    if (durationFilter.selectedIndex === -1) durationFilter.value = "";
    const number = params.get("page");
    currentPage = /^[1-9]\d*$/.test(number) ? Number(number) : 1;
    applyFilter({ replace: true });
  };

  letterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const letter = button.dataset.alphabetLetter;
      activeLetter = activeLetter === letter ? "" : letter;
      goToPage(1);
    });
  });

  durationFilter.addEventListener("change", () => goToPage(1));
  previousButton.addEventListener("click", () => goToPage(currentPage - 1));
  nextButton.addEventListener("click", () => goToPage(currentPage + 1));
  window.addEventListener("popstate", restoreCatalog);
  restoreCatalog();
}
