// Behaviour for the shared game frame (frame.css): the How-to-play drawer and the embedded flag.
// Buttons: [data-help] opens the drawer, [data-help-close] and the scrim close it. Esc closes it too.
(function () {
  "use strict";
  if (window.parent !== window) document.documentElement.classList.add("embedded");
  let opener = null;
  function setOpen(open) {
    document.body.classList.toggle("help-open", open);
    for (const b of document.querySelectorAll("[data-help]")) b.setAttribute("aria-expanded", String(open));
    if (open) { opener = document.activeElement; document.querySelector("[data-help-close]")?.focus(); }
    else if (opener) { opener.focus(); opener = null; }
  }
  document.addEventListener("click", event => {
    if (event.target.closest("[data-help]")) setOpen(!document.body.classList.contains("help-open"));
    else if (event.target.closest("[data-help-close], .scrim")) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && document.body.classList.contains("help-open")) setOpen(false);
  });
})();
