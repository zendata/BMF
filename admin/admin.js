"use strict";

const form = document.querySelector("#settings-form");
const statusLine = document.querySelector("#status");

selectCurrent();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  save();
});

function selectCurrent() {
  form.elements.timing.value = effectiveTiming();
  form.elements["angels-now"].checked = effectiveShowCurrentAngels();
  form.elements["gene-wheel"].checked = effectiveShowGeneWheel();
  form.elements["design-wheel"].checked = effectiveShowDesignWheel();
}

function save() {
  rememberSettings({
    timing: form.elements.timing.value,
    angelsNow: form.elements["angels-now"].checked,
    geneWheel: form.elements["gene-wheel"].checked,
    designWheel: form.elements["design-wheel"].checked,
  });
  statusLine.className = "status";
  statusLine.textContent = "Saved in a cookie on this browser.";
}
