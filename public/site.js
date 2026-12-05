document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", function () {
  var forms = document.querySelectorAll("form[data-inquiry]");
  Array.prototype.forEach.call(forms, enhance);
});

function enhance(form) {
  var container = form.closest(".inquiry");
  var fieldset = form.querySelector("fieldset");
  var button = form.querySelector("button[type=submit]");
  var buttonLabel = button.textContent;
  var formError = form.querySelector(".form-error");
  var requestId = null;
  var busy = false;

  form.addEventListener("input", function () { requestId = null; });

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, function (c) {
      return (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16);
    });
  }

  function clearErrors() {
    formError.hidden = true;
    formError.textContent = "";
    Array.prototype.forEach.call(form.querySelectorAll(".field-error"), function (el) { el.remove(); });
    Array.prototype.forEach.call(form.querySelectorAll("[aria-invalid]"), function (el) {
      el.removeAttribute("aria-invalid");
      var hint = el.getAttribute("data-hint");
      if (hint) el.setAttribute("aria-describedby", hint); else el.removeAttribute("aria-describedby");
    });
  }

  function showErrors(message, fields) {
    formError.textContent = message;
    formError.hidden = false;
    var first = null;
    Object.keys(fields || {}).forEach(function (name) {
      var input = form.querySelector('[name="' + name + '"]');
      if (!input || input.type === "hidden") return;
      var id = input.id + "-error";
      var span = document.createElement("span");
      span.className = "field-error";
      span.id = id;
      span.textContent = fields[name];
      input.insertAdjacentElement("afterend", span);
      input.setAttribute("aria-invalid", "true");
      var hint = input.getAttribute("data-hint");
      input.setAttribute("aria-describedby", hint ? id + " " + hint : id);
      if (!first) first = input;
    });
    (first || formError).focus();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy) return;
    clearErrors();
    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value; });
    requestId = requestId || uuid();
    data.requestId = requestId;
    busy = true;
    form.setAttribute("aria-busy", "true");
    fieldset.disabled = true;
    button.textContent = "Sending…";

    fetch("/api/inquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; });
    }).then(function (result) {
      done();
      if (!result.ok) {
        showErrors(result.body.message || "We couldn’t send this just now, but your text is still here, so try again or email us below.", result.body.fields);
        return;
      }
      var success = document.createElement("div");
      success.className = "form-success";
      success.setAttribute("role", "status");
      success.tabIndex = -1;
      success.innerHTML = "<h2>Thanks, we have your message</h2><p>We’ll read it and reply to the email address you gave us.</p>";
      form.replaceWith(success);
      success.focus();
    }).catch(function () {
      done();
      showErrors("We couldn’t send this just now, but your text is still here, so try again or email us below.");
    });
  });

  function done() {
    busy = false;
    form.removeAttribute("aria-busy");
    fieldset.disabled = false;
    button.textContent = buttonLabel;
  }

  if (container) container.classList.add("is-enhanced");
}
