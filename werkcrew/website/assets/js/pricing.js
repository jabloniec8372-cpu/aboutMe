
document.addEventListener("DOMContentLoaded", () => {
  const body = document.querySelector("#price-table-body");
  if (!body || !window.WERKCREW_SERVICES) return;
  for (const s of window.WERKCREW_SERVICES) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${s.name}</strong></td>
      <td>${s.unit}</td>
      <td><strong>from €${s.price}</strong> / ${s.unit}</td>
      <td>${s.verificationRequired ? '<span class="verification">Site / technical verification may be required</span>' : 'Standard conditions'}</td>`;
    body.appendChild(tr);
  }
});
