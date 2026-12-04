(function () {
  var root = document.documentElement;
  var form = document.getElementById("intake");
  if (!form) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var steps = Array.prototype.slice.call(form.querySelectorAll(".step"));
  var reviewAt = steps.findIndex(function (s) { return s.dataset.step === "review"; });
  var doneAt = steps.findIndex(function (s) { return s.dataset.step === "done"; });
  var index = Math.max(0, steps.findIndex(function (s) { return s.classList.contains("is-on"); }));
  var bar = document.getElementById("progress");
  var barFill = bar.querySelector(".progress__bar");
  var back = document.getElementById("back");
  var go = document.getElementById("go");
  var goText = document.getElementById("go-text");
  var close = document.getElementById("close");
  var summary = document.getElementById("summary");
  var sendErr = document.getElementById("send-err");
  var subject = document.getElementById("subject");
  var busy = false;
  var generation = 0;
  var timer = 0;
  var labels = ["Begin", "Continue", "Continue", "Continue", "Continue", "Continue", "Continue", "Send"];

  try {
    var ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && ref.pathname.indexOf("/start") !== 0) {
      close.href = ref.pathname + ref.search + ref.hash;
    }
  } catch (e) {}

  Array.prototype.forEach.call(form.querySelectorAll("[required]"), function (el) {
    el.dataset.need = "1";
    el.removeAttribute("required");
  });

  function field(name) {
    return form.elements[name];
  }
  function text(name) {
    var el = field(name);
    return el && "value" in el ? el.value.trim() : "";
  }
  function picked(name) {
    return Array.prototype.filter.call(
      form.querySelectorAll('[name="' + name + '"]:checked'),
      function () { return true; }
    ).map(function (el) { return el.value; });
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pack() {
    return {
      name: text("name"),
      creating: picked("creating").join(", "),
      idea: text("idea"),
      timing: text("timing"),
      budget: text("budget"),
      email: text("email"),
      phone: text("phone"),
      preferred: text("preferred"),
      heard: text("heard")
    };
  }
  function emailOk(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }
  function clearStep(step) {
    Array.prototype.forEach.call(step.querySelectorAll(".err"), function (el) {
      if (el.id === "send-err") return;
      el.textContent = "";
    });
    Array.prototype.forEach.call(step.querySelectorAll("[aria-invalid]"), function (el) {
      el.removeAttribute("aria-invalid");
    });
  }
  function fail(step, selector, message) {
    var el = step.querySelector(".err");
    if (el) el.textContent = message;
    var target = selector ? step.querySelector(selector) : null;
    if (target) {
      target.setAttribute("aria-invalid", "true");
      target.focus();
    }
    return false;
  }
  function validate(i) {
    var step = steps[i];
    clearStep(step);
    if (i === 1 && !text("name")) return fail(step, '[name="name"]', "A name, please.");
    if (i === 2 && !picked("creating").length) return fail(step, 'input[name="creating"]', "Pick at least one.");
    if (i === 3 && !text("idea")) return fail(step, '[name="idea"]', "A sentence is enough.");
    if (i === 4 && !text("timing")) return fail(step, 'input[name="timing"]', "Pick a timing.");
    if (i === 5 && !text("budget")) return fail(step, 'input[name="budget"]', "Pick a range.");
    if (i === 6) {
      var email = text("email");
      var preferred = text("preferred");
      var phone = text("phone");
      if (!email) return fail(step, '[name="email"]', "We need an email.");
      if (!emailOk(email)) return fail(step, '[name="email"]', "That email looks off.");
      if (!preferred) return fail(step, 'input[name="preferred"]', "How should we reach you?");
      if ((preferred === "Text" || preferred === "Call") && !phone) {
        return fail(step, '[name="phone"]', "Add a phone for a call or a text.");
      }
    }
    return true;
  }
  function paintEmail() {
    var input = field("email");
    var step = steps[6];
    var err = step.querySelector(".err");
    if (!input.dataset.touched) return;
    if (!input.value.trim()) {
      err.textContent = "";
      input.removeAttribute("aria-invalid");
      return;
    }
    if (!emailOk(input.value.trim())) {
      err.textContent = "That email looks off.";
      input.setAttribute("aria-invalid", "true");
    } else {
      err.textContent = "";
      input.removeAttribute("aria-invalid");
    }
  }
  function fillSummary() {
    var data = pack();
    var rows = [
      ["Name", data.name],
      ["Creating", data.creating],
      ["Idea", data.idea],
      ["Timing", data.timing],
      ["Budget", data.budget],
      ["Email", data.email],
      ["Phone", data.phone || "—"],
      ["Reach", data.preferred]
    ];
    summary.innerHTML = rows.map(function (row) {
      return "<div><dt class=\"mono\">" + escapeHtml(row[0]) + "</dt><dd>" + escapeHtml(row[1]) + "</dd></div>";
    }).join("");
  }
  function sync() {
    var asking = index < reviewAt;
    var mode = index === doneAt ? "done" : index === reviewAt ? "review" : "ask";
    document.body.dataset.mode = mode;
    back.hidden = index === 0 || index === doneAt;
    goText.textContent = labels[index] || "Continue";
    go.hidden = index === doneAt;
    var progress = index >= reviewAt ? 1 : (index + 1) / 7;
    barFill.style.setProperty("--p", String(progress));
    bar.setAttribute("aria-valuenow", String(Math.min(7, index + 1)));
    bar.setAttribute("aria-valuetext", index === reviewAt ? "Review" : index === doneAt ? "Sent" : (index + 1) + " of 7");
    steps.forEach(function (step, n) {
      var on = n === index;
      if (!on) step.classList.remove("is-on");
      step.toggleAttribute("inert", !on);
      step.setAttribute("aria-hidden", on ? "false" : "true");
    });
    if (index === reviewAt) fillSummary();
    if (asking) sendErr.replaceChildren();
  }
  function show(next) {
    if (next === index || next < 0 || next >= steps.length || busy) return;
    var gen = ++generation;
    var from = steps[index];
    var to = steps[next];
    window.clearTimeout(timer);
    steps.forEach(function (step) { step.classList.remove("is-leaving"); });
    from.classList.remove("is-on");
    index = next;
    to.classList.add("is-on");
    sync();
    var head = to.querySelector("h1");
    var focusable = to.querySelector("input, textarea");
    if (next === 2 || next === 4 || next === 5 || next === reviewAt || next === doneAt) focusable = null;
    (focusable || head).focus({ preventScroll: true });
    if (reduced) return;
    from.classList.add("is-leaving");
    timer = window.setTimeout(function () {
      if (gen !== generation) return;
      from.classList.remove("is-leaving");
    }, 320);
  }
  function mailto(data) {
    var body = [
      "Name: " + data.name,
      "Creating: " + data.creating,
      "Idea: " + data.idea,
      "Timing: " + data.timing,
      "Budget: " + data.budget,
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
    sendErr.replaceChildren();
    sendErr.append(document.createTextNode("That didn't send. Try again, or "));
    var link = document.createElement("a");
    link.href = mailto(data);
    link.textContent = "email us";
    sendErr.append(link);
    sendErr.append(document.createTextNode("."));
  }
  function send() {
    var data = pack();
    var trap = form.querySelector('[name="_gotcha"]');
    subject.value = "New project inquiry: " + (data.name || "someone");
    if (trap && trap.value) {
      show(doneAt);
      return;
    }
    busy = true;
    go.disabled = true;
    goText.textContent = "Sending";
    sendErr.replaceChildren();
    var payload = {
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
      heard: data.heard,
      _gotcha: trap ? trap.value : ""
    };
    fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) throw new Error("status " + res.status);
      busy = false;
      go.disabled = false;
      show(doneAt);
    }).catch(function () {
      busy = false;
      go.disabled = false;
      goText.textContent = "Send";
      showSendError(data);
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (busy) return;
    if (index < reviewAt) {
      if (validate(index)) show(index + 1);
      return;
    }
    if (index === reviewAt) {
      for (var i = 1; i <= 6; i++) {
        if (!validate(i)) {
          show(i);
          return;
        }
      }
      fillSummary();
      send();
    }
  });

  back.addEventListener("click", function () { show(index - 1); });

  form.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      var tag = event.target.tagName;
      if (tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
      if (event.target.type === "checkbox" || event.target.type === "radio") return;
      event.preventDefault();
      go.click();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") location.href = close.href;
  });

  var email = field("email");
  email.addEventListener("blur", function () {
    email.dataset.touched = "1";
    paintEmail();
  });
  email.addEventListener("input", function () {
    if (email.dataset.touched) paintEmail();
  });

  form.addEventListener("input", function (event) {
    var step = event.target.closest ? event.target.closest(".step") : null;
    if (!step || event.target === email) return;
    var err = step.querySelector(".err");
    if (err && err.id !== "send-err" && err.textContent) clearStep(step);
  });

  root.classList.add("is-ready");
  sync();
})();
