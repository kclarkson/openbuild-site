// Sends the attendee, partner, sponsor, leadership and speaker forms to /api/forms without a page reload.
// Without JavaScript the forms still post normally and the Worker redirects back.
(function () {
  var forms = document.querySelectorAll("form.js-form");

  forms.forEach(function (form) {
    var status = form.querySelector(".form-status");
    var button = form.querySelector('button[type="submit"]');

    function say(text, state) {
      if (!status) return;
      status.textContent = text;
      status.setAttribute("data-state", state);
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!form.checkValidity()) {
        var firstBad = form.querySelector(":invalid");
        say("Please fill in the required fields.", "error");
        if (firstBad) firstBad.focus();
        return;
      }

      button.disabled = true;
      say("Sending...", "pending");

      fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            if (!res.ok) throw new Error(data.message || "Something went wrong.");
            return data;
          });
        })
        .then(function (data) {
          form.reset();
          say(data.message || "Thanks. We got it.", "ok");
        })
        .catch(function (err) {
          say(err.message, "error");
        })
        .finally(function () {
          button.disabled = false;
        });
    });
  });
})();

// Mobile menu: a link to a section of this page closes the menu first, then scrolls.
// Bootstrap returns focus to the Menu button on close, which would jump back to the top.
(function () {
  var menu = document.getElementById("site-menu");
  if (!menu || !window.bootstrap) return;

  menu.addEventListener("click", function (event) {
    var link = event.target.closest("a[href*='#']");
    var offcanvas = bootstrap.Offcanvas.getInstance(menu);
    if (!link || !offcanvas || !menu.classList.contains("show")) return;
    if (link.pathname !== location.pathname) return;

    var target = document.getElementById(link.hash.slice(1));
    if (!target) return;

    event.preventDefault();
    menu.addEventListener("hidden.bs.offcanvas", function () {
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      target.scrollIntoView();
    }, { once: true });
    offcanvas.hide();
  });
})();

// Light/dark toggle. head.html sets data-theme before paint; this flips it and remembers the choice.
// Until the visitor picks one, the site keeps following their system setting.
(function () {
  var root = document.documentElement;
  var buttons = document.querySelectorAll(".theme-toggle");
  var system = window.matchMedia("(prefers-color-scheme: dark)");

  function saved() {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  }

  function apply(theme) {
    root.dataset.theme = theme;
    var label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    buttons.forEach(function (button) {
      button.setAttribute("aria-label", label);
      button.title = label;
    });
  }

  apply(root.dataset.theme === "dark" ? "dark" : "light");

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      apply(next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  });

  system.addEventListener("change", function (event) {
    if (!saved()) apply(event.matches ? "dark" : "light");
  });
})();

// Sponsor form: "I'm interested in founding" links tick the founding box on the way to the form,
// as does arriving with ?founding=1 (the link from the founding partners page).
// UTM tags from the landing URL ride along in hidden fields so outbound campaigns can be tracked.
(function () {
  var form = document.querySelector('form[data-form="sponsor"]');
  if (!form) return;
  var box = form.querySelector('input[name="founding"]');
  var params = new URLSearchParams(location.search);

  if (box && params.get("founding") === "1") box.checked = true;
  document.querySelectorAll(".js-founding").forEach(function (link) {
    link.addEventListener("click", function () { if (box) box.checked = true; });
  });

  ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (key) {
    var field = form.querySelector('input[name="' + key + '"]');
    var value = params.get(key);
    try {
      if (value) sessionStorage.setItem(key, value);
      else value = sessionStorage.getItem(key);
    } catch (e) {}
    if (field && value) field.value = value;
  });

  // form.reset() clears hidden fields too, so put the UTM values back after a send.
  form.addEventListener("reset", function () {
    setTimeout(function () {
      ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (key) {
        var field = form.querySelector('input[name="' + key + '"]');
        var value = null;
        try { value = sessionStorage.getItem(key) || params.get(key); } catch (e) { value = params.get(key); }
        if (field && value) field.value = value;
      });
    });
  });
})();
