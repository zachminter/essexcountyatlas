/*
  Keeps --header-h (css/site.css) equal to the header's real height.

  The header is fixed at the top, and the full-page maps and the story start
  just below it (they use var(--header-h)). How many rows the menu needs
  depends on the window width, so instead of guessing, this measures the
  header and updates the value whenever its size changes.

  Every page loads it with <script src="js/header-height.js"></script>.
*/
(function () {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const set = () =>
    document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");
  set();
  if ("ResizeObserver" in window) new ResizeObserver(set).observe(header);
  window.addEventListener("resize", set);
})();
