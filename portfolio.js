"use strict";

const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#navigation");
const smallScreen = window.matchMedia("(max-width: 540px)");

function setMenu(open) {
  navigation.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}

function updateNavigation() {
  menuToggle.hidden = !smallScreen.matches;
  setMenu(false);
}
document.querySelector(".nav-row").classList.add("js-nav");
updateNavigation();
smallScreen.addEventListener("change", updateNavigation);
menuToggle.addEventListener("click", () => setMenu(menuToggle.getAttribute("aria-expanded") === "false"));
navigation.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navigation.classList.contains("is-open")) {
    setMenu(false);
    menuToggle.focus();
  }
});

const viewSwitch = document.querySelector("#view-switch");
const terminal = document.querySelector("#terminal");
viewSwitch.hidden = false;
viewSwitch.addEventListener("click", () => {
  const opening = terminal.hidden;
  terminal.hidden = !opening;
  document.querySelector(".studio-image").hidden = opening;
  viewSwitch.setAttribute("aria-expanded", String(opening));
  viewSwitch.querySelector("span").textContent = opening ? "Desktop" : "Terminal";
  viewSwitch.querySelector("use").setAttribute("href", "assets/icons.svg#" + (opening ? "desktop" : "terminal"));
  document.querySelector("#window-name").textContent = opening ? "studio.terminal" : "studio.desktop";
});

const form = document.querySelector("#inquiry");
const service = document.querySelector("#service");
const brief = document.querySelector("#brief");
const statusMessage = document.querySelector("#form-status");
const fallback = document.querySelector("#email-fallback");
const submit = form.querySelector(".submit");
const defaultHint = document.querySelector("#brief-hint").textContent;
const hints = {
  "Website building": "What pages and features do you need? Include your current site if you have one.",
  "App building": "Who will use the app, on which platforms, and what should they be able to do?",
  "Content writing": "What is the topic, audience, format, and approximate word count?",
  "Video editing": "Which platform is the video for? Describe your footage, editing style, and target length.",
  "Social media support": "Which channels do you use, who is your audience, and what would you like help with?",
  "Cloud and backend": "Describe your existing stack, the integration or infrastructure you need, and any constraints."
};

function updateBrief() {
  document.querySelector("#brief-hint").textContent = hints[service.value] || defaultHint;
  form.elements._subject.value = service.value ? "Portfolio inquiry — " + service.value : "Portfolio project inquiry";
}

service.addEventListener("change", updateBrief);
for (const link of document.querySelectorAll("[data-service]")) {
  link.addEventListener("click", () => {
    if (submit.disabled) return;
    service.value = link.dataset.service;
    updateBrief();
    clearFeedback();
    document.querySelector("#visitor-name").focus({preventScroll: true});
  });
}

function clearFeedback() {
  if (!submit.disabled) statusMessage.textContent = "";
  fallback.hidden = true;
}
form.addEventListener("input", clearFeedback);
form.addEventListener("change", clearFeedback);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const name = form.elements.name.value.trim();
  const message = brief.value.trim();
  for (const [input, value] of [[form.elements.name, name], [brief, message]]) {
    if (!value) {
      input.setCustomValidity("Please add a few details here.");
      input.reportValidity();
      input.addEventListener("input", () => input.setCustomValidity(""), {once: true});
      return;
    }
  }

  updateBrief();
  const fields = Object.fromEntries(new FormData(form));
  fields.name = name;
  fields["Project details"] = message;
  const subject = fields._subject;
  const target = "sagardipdebnath@gmail.com";
  const body = [
    "Hi Sagardip,", "", "Service: " + fields.Service, "Name: " + name,
    "Reply email: " + fields.email, "Timeline: " + (fields.Timeline.trim() || "To be discussed"),
    "", message
  ].join("\n");
  fallback.href = "mailto:" + target + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  fallback.hidden = true;
  submit.disabled = true;
  submit.querySelector("span").textContent = "Sending…";
  statusMessage.textContent = "";
  form.setAttribute("aria-busy", "true");
  // Keep the submitted brief intact until the relay responds.
  const controls = Array.from(form.querySelectorAll("input:not([type=hidden]), select, textarea"));
  controls.forEach(control => { control.disabled = true; });
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch("https://formsubmit.co/ajax/" + target, {
      method: "POST",
      headers: {"Content-Type": "application/json", "Accept": "application/json"},
      body: JSON.stringify(fields),
      signal: controller.signal
    });
    const result = await response.json();
    if (/activat|confirm your email/i.test(String(result.message || ""))) {
      statusMessage.textContent = "Email delivery is awaiting activation. You can send your brief from your email app below.";
      fallback.hidden = false;
    } else if (response.ok && (result.success === true || result.success === "true")) {
      statusMessage.textContent = "Thank you, " + name + ". Your " + fields.Service.toLowerCase() + " inquiry was accepted for delivery.";
      form.reset();
      updateBrief();
    } else {
      throw new Error("Submission was not accepted");
    }
  } catch {
    statusMessage.textContent = "We couldn’t confirm delivery. Your details are still here. Try again or send the prepared email below.";
    fallback.hidden = false;
  } finally {
    clearTimeout(timer);
    controls.forEach(control => { control.disabled = false; });
    submit.disabled = false;
    submit.querySelector("span").textContent = "Send inquiry";
    form.removeAttribute("aria-busy");
  }
});
updateBrief();
