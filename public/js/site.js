// Sends the attendee, partner and speaker forms to /api/forms without a page reload.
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
