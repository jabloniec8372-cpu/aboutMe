
document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.querySelector(".menu-btn");
  const nav = document.querySelector(".nav-links");
  if (menuBtn && nav) menuBtn.addEventListener("click", () => nav.classList.toggle("open"));

  const path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(a => {
    const href = a.getAttribute("href");
    if (href === path || (path === "" && href === "index.html")) a.classList.add("active");
  });

  const cfg = window.WERKCREW_CONFIG || {};
  document.querySelectorAll("[data-contact='phone']").forEach(el => el.textContent = cfg.phone || "ADD_PHONE_NUMBER");
  document.querySelectorAll("[data-contact='email']").forEach(el => el.textContent = cfg.email || "ADD_EMAIL_ADDRESS");
  document.querySelectorAll("[data-company]").forEach(el => el.textContent = cfg.companyName || "Klarwerk");
  document.querySelectorAll("[data-service-area]").forEach(el => el.textContent = cfg.serviceArea || "Berlin & Brandenburg");
});
