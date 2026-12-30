// Shows what each version of the Worker would store for one visit.
// The path rules are copied from src/index.js. Nothing is sent anywhere.
(function () {
  const input = document.getElementById("visit-path");
  const body = document.getElementById("stored-rows");
  if (!input) return;
  const ALLOWED = ["/", "/aboutme", "/blogpage", "/projects", "/photos", "/blog/wireshark"];
  const PROBES = [
    [/(^|\/)\.env(?:[./~]|$)/, "/.env"],
    [/(^|\/)\.git(?:\/|$)/, "/.git/config"],
    [/(^|\/)\.svn\//, "/.svn/entries"],
    [/(^|\/)\.aws\/credentials/, "/.aws/credentials"],
    [/(^|\/)\.ssh\//, "/.ssh/config"],
    [/(^|\/)wp-config\.php/, "/wp-config.php"],
    [/\/\.\.(\/|$)|^\/etc\/passwd$/, "/etc/passwd"],
    [/^\/app\/config(\/|$)/, "/app/config/"],
    [/^\/config\.(json|php|ya?ml)$/, "/config.json"],
    [/^\/phpmyadmin(\/|$)/, "/phpmyadmin"],
    [/^\/server-status$/, "/server-status"],
    [/^\/actuator\/(env|heapdump)$/, "/actuator/env"],
    [/^\/debug\/default\//, "/debug/default/"]
  ];

  function storedPath(raw) {
    const path = raw.split(/[?#]/, 1)[0];
    if (ALLOWED.includes(path)) return path;
    let decoded = path.toLowerCase();
    for (let i = 0; i < 2; i += 1) {
      try { decoded = decodeURIComponent(decoded).toLowerCase(); } catch (error) { break; }
    }
    decoded = decoded.replaceAll("\\", "/");
    const probe = PROBES.find(function (rule) { return rule[0].test(decoded); });
    return probe ? probe[1] : "/[unlisted]";
  }

  function device() {
    const ua = navigator.userAgent;
    const ipad = /ipad/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const type = ipad || /tablet|android(?!.*mobile)/i.test(ua) ? "tablet"
      : /mobile|iphone|ipod/i.test(ua) ? "mobile"
        : /windows nt|macintosh|x11|cros/i.test(ua) ? "desktop" : "unknown";
    const os = /iphone|ipad|ipod/i.test(ua) || ipad ? "iOS" : /android/i.test(ua) ? "Android"
      : /windows nt/i.test(ua) ? "Windows" : /macintosh/i.test(ua) ? "macOS"
        : /cros/i.test(ua) ? "ChromeOS" : /linux/i.test(ua) ? "Linux" : "unknown";
    const browser = /edg\/|edga\/|edgios\//i.test(ua) ? "Edge" : /opr\/|opt\//i.test(ua) ? "Opera"
      : /firefox|fxios/i.test(ua) ? "Firefox" : /chrome|crios/i.test(ua) ? "Chrome"
        : /safari/i.test(ua) ? "Safari" : "unknown";
    return [type, os, browser].join(", ");
  }

  function update() {
    const raw = input.value.startsWith("/") ? input.value : "/" + input.value;
    const rows = [
      ["Address", "https://example.com" + raw, storedPath(raw)],
      ["Browser", navigator.userAgent, device()],
      ["IP address", "Kept, with no end date", "Kept for 7 days by default"],
      ["Place", "Country and city", "One added to the monthly totals for the country and city"],
      ["Who you are", "An ID that never expires", "A random ID that expires after 90 days"]
    ];
    body.replaceChildren(...rows.map(function (row) {
      const line = document.createElement("tr");
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = row[0];
      const before = document.createElement("td");
      before.dataset.label = "First version";
      before.textContent = row[1];
      const after = document.createElement("td");
      after.dataset.label = "Second version";
      after.textContent = row[2] || "Not stored by default";
      after.className = row[2] ? "kept" : "gone";
      line.append(name, before, after);
      return line;
    }));
  }

  input.addEventListener("input", update);
  document.querySelectorAll("[data-visit]").forEach(function (button) {
    button.addEventListener("click", function () {
      input.value = button.dataset.visit;
      update();
    });
  });
  update();
})();
