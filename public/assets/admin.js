/* Owner upload page. The password is only kept in memory on this page. */
(function () {
  "use strict";
  var pw = "";
  var form = document.getElementById("login");
  var msg = document.getElementById("loginMsg");
  var list = document.getElementById("list");
  var rows = document.getElementById("rows");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function kb(n) { return n ? (n / 1024).toFixed(0) + " KB" : "?"; }

  function load() {
    return fetch("/api/admin/files", { headers: { Authorization: "Bearer " + pw } }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, data: j }; });
    });
  }

  function render(data) {
    rows.textContent = "";
    data.packs.forEach(function (p) {
      var card = el("div", "panel");
      card.appendChild(el("h3", "", p.name));
      var state = el("p", "", p.file ? "Uploaded: " + kb(p.file.size) + (p.file.uploadedAt ? ", " + new Date(p.file.uploadedAt).toLocaleString() : "") : "No file yet");
      state.style.color = p.file ? "var(--green)" : "var(--pink)";
      card.appendChild(state);
      card.appendChild(el("p", "note", "Stored as " + p.key));
      var input = el("input");
      input.type = "file";
      input.setAttribute("aria-label", "File for " + p.name);
      var btn = el("button", "btn sm", p.file ? "REPLACE FILE" : "UPLOAD FILE");
      btn.type = "button";
      var out = el("p", "", "");
      out.setAttribute("role", "status");
      btn.addEventListener("click", function () {
        var f = input.files && input.files[0];
        if (!f) { out.textContent = "Choose a file first."; return; }
        btn.disabled = true; out.textContent = "Uploading " + kb(f.size) + "...";
        fetch("/api/admin/files?pack=" + encodeURIComponent(p.slug), { method: "PUT", headers: { Authorization: "Bearer " + pw, "Content-Type": "application/octet-stream" }, body: f })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, data: j }; }); })
          .then(function (res) {
            btn.disabled = false;
            if (res.ok) { out.textContent = "Done."; refresh(); }
            else out.textContent = (res.data && res.data.message) || "Upload failed.";
          })
          .catch(function () { btn.disabled = false; out.textContent = "Network error."; });
      });
      card.appendChild(input);
      card.appendChild(btn);
      card.appendChild(out);
      rows.appendChild(card);
    });
  }

  function refresh() {
    load().then(function (r) { if (r.status === 200) render(r.data); });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    pw = document.getElementById("pw").value;
    msg.textContent = "Checking...";
    load().then(function (r) {
      if (r.status === 200) { form.hidden = true; list.hidden = false; render(r.data); }
      else { msg.textContent = (r.data && r.data.message) || "Not available."; pw = ""; }
    }).catch(function () { msg.textContent = "Network error."; });
  });
})();
