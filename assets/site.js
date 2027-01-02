// marinsek.me: header menu, contact form, image viewer and the workflow illustration.
(function () {
  "use strict";
  var TO_ADDRESS = "portfolio@azure.mozmail.com";

  document.documentElement.classList.add("js");

  // ---- Header: a line under it once the page moves, and the phone menu ----
  var head = document.querySelector(".site-head");
  var menu = document.getElementById("menu");
  var onScroll = function () { head.classList.toggle("scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (menu.hidePopover) {
    var closeMenu = function () { menu.hidePopover(); };
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) { closeMenu(); }
    });
    menu.addEventListener("focusout", function (event) { // tabbed past the last link
      var next = event.relatedTarget;
      if (next && !menu.contains(next) && !next.closest(".menu-btn")) { closeMenu(); }
    });
    window.matchMedia("(max-width: 40rem)").addEventListener("change", closeMenu);
  }

  // ---- Workflow illustration: follow one contact down either branch ----
  document.querySelectorAll(".flow").forEach(function (flow) {
    var buttons = flow.querySelectorAll(".flow-pick button");
    function choose(path) {
      flow.setAttribute("data-path", path);
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.value === path));
      });
    }
    var said = flow.querySelector("[role=status]");
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        choose(b.value);
        said.textContent = b.value === "yes"
          ? "Opened: added to the Ready to register list, then the team follows up in person."
          : "Not opened: wait, then a short text reminder, then an email with a new subject line.";
      });
    });
    if (buttons.length) { choose("yes"); }
  });

  // ---- Image viewer: every a[data-zoom] on the page, in order ----
  var links = Array.prototype.slice.call(document.querySelectorAll("a[data-zoom]"));
  if (links.length && window.HTMLDialogElement) {
    var viewer = document.createElement("dialog");
    viewer.className = "viewer";
    viewer.setAttribute("aria-label", "Image viewer");
    viewer.innerHTML =
      '<div class="viewer-bar">' +
      '<button type="button" data-full aria-pressed="false">Full size</button>' +
      '<button type="button" data-go="-1">Previous</button>' +
      '<button type="button" data-go="1">Next</button>' +
      '<button type="button" data-close>Close</button></div>' +
      '<div class="viewer-pane" tabindex="0" role="group" aria-label="Image"><img alt=""></div>' +
      '<p aria-live="polite"></p>';
    document.body.appendChild(viewer);
    var picture = viewer.querySelector("img");
    var caption = viewer.querySelector("p");
    var pane = viewer.querySelector(".viewer-pane");
    var fullButton = viewer.querySelector("[data-full]");
    var index = 0;

    var setFull = function (on) {
      viewer.classList.toggle("full", on);
      fullButton.setAttribute("aria-pressed", String(on));
      pane.scrollTo(0, 0);
    };
    var reveal = function () {
      picture.style.visibility = "";
      if (picture.naturalWidth) {
        viewer.style.setProperty("--natural", picture.naturalWidth + "px");
      }
    };
    picture.onload = reveal;
    picture.onerror = reveal;

    var show = function (i) {
      index = (i + links.length) % links.length;
      var link = links[index];
      var figcaption = link.parentElement.querySelector("figcaption");
      setFull(false);
      picture.style.visibility = "hidden"; // don't show the last picture under this caption
      picture.alt = link.querySelector("img").alt;
      picture.src = link.href;
      if (picture.complete) { reveal(); }
      caption.textContent = (index + 1) + " of " + links.length + ". " +
        (figcaption ? figcaption.textContent.trim() : picture.alt);
    };
    links.forEach(function (link, i) {
      link.addEventListener("click", function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey) { return; }
        event.preventDefault();
        show(i);
        viewer.showModal();
      });
    });
    viewer.addEventListener("click", function (event) {
      var button = event.target.closest("button");
      if (button && button.dataset.go) { show(index + Number(button.dataset.go)); return; }
      if (button === fullButton) { setFull(!viewer.classList.contains("full")); return; }
      if (button || (event.target !== caption && !pane.contains(event.target))) { viewer.close(); }
    });
    viewer.addEventListener("keydown", function (event) {
      if (viewer.classList.contains("full")) { return; } // arrows scroll the picture
      if (event.key === "ArrowLeft") { show(index - 1); }
      if (event.key === "ArrowRight") { show(index + 1); }
    });
    viewer.addEventListener("close", function () { links[index].focus(); });
  }

  // ---- Resume: print / save as PDF ----
  document.querySelectorAll("[data-print]").forEach(function (button) {
    button.hidden = false;
    button.addEventListener("click", function () { window.print(); });
  });

  // ---- Copy the email address ----
  document.querySelectorAll("[data-copy]").forEach(function (button) {
    if (!navigator.clipboard) { return; }
    button.hidden = false;
    var said = button.parentElement.querySelector("[data-copy-status]");
    var timer;
    button.addEventListener("click", function () {
      clearTimeout(timer);
      said.textContent = "";
      navigator.clipboard.writeText(TO_ADDRESS).then(function () {
        said.textContent = "Address copied.";
        timer = setTimeout(function () { said.textContent = ""; }, 4000);
      }, function () {
        said.textContent = "Couldn't copy. Please select the address instead.";
      });
    });
  });

  // ---- Contact form: check it, then open the visitor's email app, pre-filled ----
  var form = document.querySelector("#contact form");
  if (!form) { return; }
  var status = form.querySelector("[role=status]");

  function problemWith(field) {
    var value = field.value.trim();
    if (field.required && !value) { return field.dataset.missing; }
    if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return "That email address looks incomplete. Check it has an @ and a domain.";
    }
    return "";
  }
  function mark(field, problem) {
    var note = document.getElementById(field.id + "-error");
    if (!note) { return; }
    note.textContent = problem;
    if (problem) { field.setAttribute("aria-invalid", "true"); }
    else { field.removeAttribute("aria-invalid"); }
  }

  form.noValidate = true;
  form.addEventListener("input", function (event) {
    mark(event.target, "");
    status.textContent = "";
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var firstBad = null;
    Array.prototype.forEach.call(form.elements, function (field) {
      if (!field.name) { return; }
      var problem = problemWith(field);
      mark(field, problem);
      if (problem && !firstBad) { firstBad = field; }
    });
    if (firstBad) { status.textContent = ""; firstBad.focus(); return; }

    var value = function (name) { return form.elements[name].value.trim(); };
    var details = [
      ["Name", value("name")], ["Email", value("email")],
      ["Company", value("company")], ["Phone", value("phone")]
    ].filter(function (row) { return row[1]; })
      .map(function (row) { return row[0] + ": " + row[1]; });

    var body = value("message") + "\n\n---\n" + details.join("\n");
    window.location.href = "mailto:" + TO_ADDRESS +
      "?subject=" + encodeURIComponent(value("topic") + " - " + value("name")) +
      "&body=" + encodeURIComponent(body.replace(/\r?\n/g, "\r\n"));
    status.textContent = "Your email app should open with this message ready to send. " +
      "Check it's all there first. If nothing opens, write to " + TO_ADDRESS + ".";
  });
})();
