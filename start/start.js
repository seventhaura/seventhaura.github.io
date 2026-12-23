(function () {
  var form = document.getElementById("intake");
  var grid = document.querySelector(".cursor-grid");
  var btn = document.getElementById("menu-btn");
  var sheet = document.getElementById("menu-sheet");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (grid && !reduce) {
    var pending = false, last = null, timer = 0;
    window.addEventListener("pointermove", function (e) {
      last = e; if (pending) return; pending = true;
      requestAnimationFrame(function () {
        pending = false;
        grid.style.setProperty("--mx", last.clientX + "px");
        grid.style.setProperty("--my", last.clientY + "px");
        if (last.pointerType !== "touch") {
          grid.classList.add("is-on");
          clearTimeout(timer);
          timer = setTimeout(function () { grid.classList.remove("is-on"); }, 1100);
        }
      });
    }, { passive: true });
    document.addEventListener("pointerleave", function () { grid.classList.remove("is-on"); });
  }

  if (btn && sheet) {
    var label = btn.querySelector(".menu-btn__label");
    var isOpen = function () { return btn.getAttribute("aria-expanded") === "true"; };
    function openMenu() {
      sheet.hidden = false;
      requestAnimationFrame(function () { sheet.classList.add("is-open"); });
      btn.setAttribute("aria-expanded", "true");
      if (label) label.textContent = "Close";
    }
    function closeMenu() {
      sheet.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
      if (label) label.textContent = "Menu";
      setTimeout(function () { if (!isOpen()) sheet.hidden = true; }, reduce ? 0 : 450);
    }
    btn.addEventListener("click", function () { isOpen() ? closeMenu() : openMenu(); });
    document.addEventListener("pointerdown", function (e) {
      if (isOpen() && !sheet.contains(e.target) && !btn.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (isOpen() && e.key === "Escape") { e.preventDefault(); closeMenu(); }
    });
    sheet.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
  }

  if (!form) return;

  var go = document.getElementById("go");
  var goText = document.getElementById("go-text");
  var err = document.getElementById("form-err");
  var subject = document.getElementById("subject");
  var busy = false;

  function field(name) { return form.elements[name]; }
  function text(name) {
    var el = field(name);
    return el && "value" in el ? String(el.value).trim() : "";
  }
  function picked(name) {
    return Array.prototype.filter.call(form.querySelectorAll('[name="' + name + '"]:checked'), function () { return true; })
      .map(function (el) { return el.value; });
  }
  function emailOk(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value); }
  function pack() {
    return {
      name: text("name"),
      creating: picked("creating").join(", "),
      idea: text("idea"),
      timing: text("timing"),
      budget: text("budget"),
      location: text("location"),
      email: text("email"),
      phone: text("phone"),
      preferred: text("preferred"),
      heard: text("heard")
    };
  }
  function fail(message, selector) {
    err.textContent = message;
    err.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    var target = selector ? form.querySelector(selector) : null;
    if (target) target.focus({ preventScroll: true });
    return false;
  }
  function validate() {
    err.textContent = "";
    if (!text("name")) return fail("A name, please.", '[name="name"]');
    if (!picked("creating").length) return fail("Pick at least one kind of work.", 'input[name="creating"]');
    if (!text("idea")) return fail("A sentence is enough.", '[name="idea"]');
    if (!text("timing")) return fail("Pick a timeline.", '[name="timing"]');
    if (!text("budget")) return fail("Pick a budget range, or Not sure yet.", '[name="budget"]');
    var email = text("email");
    if (!email) return fail("We need an email.", '[name="email"]');
    if (!emailOk(email)) return fail("That email looks off.", '[name="email"]');
    var preferred = text("preferred");
    if (!preferred) return fail("How should we reach you?", 'input[name="preferred"]');
    if ((preferred === "Text" || preferred === "Call") && !text("phone")) {
      return fail("Add a phone for a call or a text.", '[name="phone"]');
    }
    return true;
  }
  function mailto(data) {
    var body = [
      "Name: " + data.name,
      "Creating: " + data.creating,
      "Idea: " + data.idea,
      "Timeline: " + data.timing,
      "Budget: " + data.budget,
      "Location: " + data.location,
      "Email: " + data.email,
      "Phone: " + data.phone,
      "Preferred: " + data.preferred,
      "Heard: " + data.heard
    ].join("\n");
    return "mailto:contact@seventhaura.com?subject=" +
      encodeURIComponent("New project inquiry: " + data.name) +
      "&body=" + encodeURIComponent(body);
  }
  function showSendError(data) {
    err.replaceChildren();
    err.append(document.createTextNode("That didn't send. Try again, or "));
    var link = document.createElement("a");
    link.href = mailto(data);
    link.textContent = "email us";
    err.append(link);
    err.append(document.createTextNode("."));
  }

  form.setAttribute("novalidate", "");
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy || !validate()) return;
    var data = pack();
    var trap = form.querySelector('[name="_gotcha"]');
    subject.value = "New project inquiry: " + (data.name || "someone");
    if (trap && trap.value) {
      location.href = "/start/thanks.html";
      return;
    }
    busy = true;
    go.disabled = true;
    goText.textContent = "Sending";
    fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        form_name: "Start a Project",
        _subject: subject.value,
        name: data.name,
        email: data.email,
        phone: data.phone,
        preferred: data.preferred,
        creating: data.creating,
        idea: data.idea,
        timing: data.timing,
        budget: data.budget,
        location: data.location,
        heard: data.heard,
        _gotcha: trap ? trap.value : ""
      })
    }).then(function (res) {
      if (!res.ok) throw new Error("status " + res.status);
      location.href = "/start/thanks.html";
    }).catch(function () {
      busy = false;
      go.disabled = false;
      goText.textContent = "Send";
      showSendError(data);
    });
  });
})();
