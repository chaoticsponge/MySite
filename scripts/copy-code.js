// Colours each code block and adds a copy icon, which turns into a tick once the code is copied.
(function () {
  // Leaves out blank lines around the code and any indent that every line shares.
  function text(code) {
    const lines = code.textContent.replace(/^(\s*\n)+/, "").trimEnd().split("\n");
    const indent = Math.min(...lines.filter(function (l) { return l.trim(); }).map(function (l) { return l.search(/\S/); }));
    return lines.map(function (l) { return l.slice(indent); }).join("\n");
  }

  // Code colours come from the text, so posts need no extra markup
  function escape(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  document.querySelectorAll(".mac-terminal code").forEach(function (code) {
    if (code.children.length) return;
    code.innerHTML = text(code).split("\n").map(function (line) {
      if (/^\s*#/.test(line)) return `<span class="c">${escape(line)}</span>`;
      // Words such as "and" are only operators inside a Wireshark filter
      const filter = /==|^(frame|host) /.test(line);
      const pieces = filter
        ? /("[^"]*"|==|→|\b(?:and|or|not|contains)\b)/
        : /("[^"]*"|&&|→|\bsudo\b)/;
      return line.split(pieces).map(function (part, i) {
        return i % 2 ? `<span class="${part[0] === '"' ? "s" : "o"}">${escape(part)}</span>` : escape(part);
      }).join("");
    }).join("\n");
  });

  if (!navigator.clipboard) return;
  const COPY = '<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>';
  const TICK = '<path d="M4.5 12.5l5 5 10-11"/>';
  function set(button, icon, label) {
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icon + "</svg>";
    button.setAttribute("aria-label", label);
    button.title = label;
  }
  document.querySelectorAll("pre.mac-terminal").forEach(function (block) {
    const code = block.querySelector("code");
    const wrap = document.createElement("div");
    wrap.className = "code-block";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy-code";
    set(button, COPY, "Copy");
    const status = document.createElement("span");
    status.className = "visually-hidden";
    status.setAttribute("role", "status");
    block.before(wrap);
    wrap.append(block, button, status);
    let timer;
    button.addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(text(code));
        set(button, TICK, "Copied");
        status.textContent = "Copied";
      } catch (error) {
        getSelection().selectAllChildren(code);
        set(button, COPY, "Selected, copy it with the keyboard");
        status.textContent = "Selected, copy it with the keyboard";
      }
      clearTimeout(timer);
      timer = setTimeout(function () { set(button, COPY, "Copy"); status.textContent = ""; }, 2000);
    });
  });
})();
