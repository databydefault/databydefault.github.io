/* =========================================================
   DATA BY DEFAULT — INTERACTIONS
========================================================= */

(function () {
  "use strict";

  const body = document.body;
  const themeButton = document.getElementById("theme");
  const siteHeader = document.querySelector(".site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const siteNav = document.getElementById("site-nav");

  // Colour theme: remember the visitor's choice when storage is available.
  let savedTheme = null;
  try {
    savedTheme = window.localStorage.getItem("dbd-theme");
  } catch (error) {
    savedTheme = null;
  }

  if (savedTheme === "dark") body.classList.add("dark");

  function updateThemeButton() {
    if (!themeButton) return;
    const isDark = body.classList.contains("dark");
    themeButton.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    themeButton.setAttribute("aria-pressed", String(isDark));
  }

  updateThemeButton();

  if (themeButton) {
    themeButton.addEventListener("click", function () {
      body.classList.toggle("dark");
      const theme = body.classList.contains("dark") ? "dark" : "light";
      try {
        window.localStorage.setItem("dbd-theme", theme);
      } catch (error) {
        // Theme switching still works for this page when storage is unavailable.
      }
      updateThemeButton();
    });
  }

  // Mobile navigation.
  function closeMenu() {
    if (!siteHeader || !menuToggle) return;
    siteHeader.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
  }

  if (menuToggle && siteHeader) {
    menuToggle.addEventListener("click", function () {
      const isOpen = siteHeader.classList.toggle("menu-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    });
  }

  if (siteNav) {
    siteNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  // Keep the copyright year current.
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // Contact form.
  const contactForm = document.getElementById("contact-form");
  const contactStatus = document.getElementById("contact-status");
  const submitButton = contactForm ? contactForm.querySelector(".contact-submit") : null;

  if (contactForm) {
    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.innerHTML = 'Sending <span aria-hidden="true">…</span>';
      }
      if (contactStatus) {
        contactStatus.textContent = "";
        contactStatus.classList.remove("is-error");
      }

      try {
        const response = await fetch(contactForm.action, {
          method: "POST",
          headers: { "Accept": "application/json" },
          body: new FormData(contactForm)
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error("Form submission failed");

        if (contactStatus) contactStatus.textContent = "Message sent — I'll get back to you shortly.";
        contactForm.reset();
      } catch (error) {
        if (contactStatus) {
          contactStatus.textContent = "Something went wrong. Please try again, or email me directly.";
          contactStatus.classList.add("is-error");
        }
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.innerHTML = 'Send message <span aria-hidden="true">↗</span>';
        }
      }
    });
  }

  // GoatCounter visitor count.
  const visitCount = document.getElementById("visit-count");
  if (visitCount) {
    fetch("https://databydefault.goatcounter.com/counter/TOTAL.json")
      .then(function (response) {
        if (!response.ok) throw new Error("Visitor count unavailable");
        return response.json();
      })
      .then(function (data) {
        if (data && data.count) visitCount.textContent = "VISITORS · " + data.count;
      })
      .catch(function () {
        visitCount.textContent = "";
      });
  }

  // Audio preview retained from the existing portfolio.
  const playButton = document.getElementById("music-play");
  const progress = document.querySelector("#audio-progress span");
  const currentTime = document.getElementById("music-current");
  const durationTime = document.getElementById("music-duration");

  if (playButton) {
    const preview = new Audio("https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/7e/cb/7d/7ecb7df0-1db3-4c39-9a97-e8e23ffee8ef/mzaf_324801075856703884.plus.aac.ep.m4a");
    preview.preload = "none";

    function formatTime(seconds) {
      if (!Number.isFinite(seconds)) return "0:00";
      const mins = Math.floor(seconds / 60);
      const secs = String(Math.floor(seconds % 60)).padStart(2, "0");
      return mins + ":" + secs;
    }

    playButton.addEventListener("click", async function () {
      try {
        if (preview.paused) {
          await preview.play();
          playButton.innerHTML = 'Pause preview <span aria-hidden="true">Ⅱ</span>';
        } else {
          preview.pause();
          playButton.innerHTML = 'Play preview <span aria-hidden="true">▶</span>';
        }
      } catch (error) {
        playButton.textContent = "Preview unavailable";
        playButton.disabled = true;
      }
    });

    preview.addEventListener("timeupdate", function () {
      if (progress && preview.duration) {
        progress.style.width = (preview.currentTime / preview.duration * 100) + "%";
      }
      if (currentTime) currentTime.textContent = formatTime(preview.currentTime);
    });

    preview.addEventListener("loadedmetadata", function () {
      if (durationTime) durationTime.textContent = formatTime(preview.duration);
    });

    preview.addEventListener("ended", function () {
      playButton.innerHTML = 'Play preview <span aria-hidden="true">▶</span>';
      if (progress) progress.style.width = "0";
      if (currentTime) currentTime.textContent = "0:00";
    });
  }

  // Smooth anchor navigation for browsers that do not support CSS smooth scrolling.
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (event) {
      const targetId = anchor.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const target = document.querySelector(targetId);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      if (history && history.replaceState) history.replaceState(null, "", targetId);
    });
  });
})();
