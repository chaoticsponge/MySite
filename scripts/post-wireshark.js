// Packet filter in the Wireshark guide: a small, real version of Wireshark's display filters.
// The packets are made up. 203.0.113.x and .example are reserved for examples.
(function () {
  const ME = "192.168.1.5", GATE = "192.168.1.1", NAS = "192.168.1.10", WEB = "203.0.113.80";
  const packet = (src, dst, proto, info, more = {}) => ({ src, dst, proto, info, ...more });
  const tcp = (src, dst, sport, dport, proto, info, more) => packet(src, dst, proto, info, { tcp: [sport, dport], ...more });
  const udp = (src, dst, sport, dport, proto, info) => packet(src, dst, proto, info, { udp: [sport, dport] });
  const packets = [
    packet("Laptop", "Broadcast", "ARP", `Who has ${GATE}? Tell ${ME}`),
    packet("Router", "Laptop", "ARP", `${GATE} is at 02:00:5e:10:00:01`),
    udp(ME, GATE, 51544, 53, "DNS", "Standard query A shop.example"),
    udp(GATE, ME, 53, 51544, "DNS", `Standard query response A ${WEB}`),
    tcp(ME, WEB, 49712, 80, "TCP", "49712 → 80 [SYN]", { syn: 1 }),
    tcp(WEB, ME, 80, 49712, "TCP", "80 → 49712 [SYN, ACK]", { syn: 1, ack: 1 }),
    tcp(ME, WEB, 49712, 80, "TCP", "49712 → 80 [ACK]", { ack: 1 }),
    tcp(ME, WEB, 49712, 80, "HTTP", "GET /login HTTP/1.1", { ack: 1 }),
    tcp(WEB, ME, 80, 49712, "HTTP", "HTTP/1.1 200 OK (text/html)", { ack: 1, data: '<input type="password">' }),
    tcp(ME, WEB, 49712, 80, "HTTP", "POST /login HTTP/1.1", { ack: 1, data: "user=guest&password=letmein" }),
    tcp(WEB, ME, 80, 49712, "HTTP", "HTTP/1.1 302 Found", { ack: 1 }),
    udp(NAS, GATE, 40112, 53, "DNS", "Standard query A time.example"),
    udp(GATE, NAS, 53, 40112, "DNS", "Standard query response A 203.0.113.12"),
    tcp(ME, NAS, 49720, 21, "TCP", "49720 → 21 [SYN]", { syn: 1 }),
    tcp(NAS, ME, 21, 49720, "TCP", "21 → 49720 [SYN, ACK]", { syn: 1, ack: 1 }),
    tcp(ME, NAS, 49720, 21, "TCP", "49720 → 21 [ACK]", { ack: 1 }),
    tcp(NAS, ME, 21, 49720, "FTP", "Response: 220 Welcome", { ack: 1 }),
    tcp(ME, NAS, 49720, 21, "FTP", "Request: USER guest", { ack: 1 }),
    tcp(NAS, ME, 21, 49720, "FTP", "Response: 331 Please specify the password.", { ack: 1 }),
    tcp(ME, NAS, 49720, 21, "FTP", "Request: PASS letmein", { ack: 1 }),
  ].map((p, i) => ({ ...p, no: i + 1 }));

  const both = (list) => list || [];
  const isIp = (p) => p.proto !== "ARP";
  const fields = {
    "ip.addr": (p) => isIp(p) ? [p.src, p.dst] : [],
    "ip.src": (p) => isIp(p) ? [p.src] : [],
    "ip.dst": (p) => isIp(p) ? [p.dst] : [],
    "tcp.port": (p) => both(p.tcp),
    "tcp.srcport": (p) => both(p.tcp).slice(0, 1),
    "tcp.dstport": (p) => both(p.tcp).slice(1),
    "udp.port": (p) => both(p.udp),
    "udp.srcport": (p) => both(p.udp).slice(0, 1),
    "udp.dstport": (p) => both(p.udp).slice(1),
    "tcp.flags.syn": (p) => p.tcp ? [p.syn || 0] : [],
    "tcp.flags.ack": (p) => p.tcp ? [p.ack || 0] : [],
    "frame.number": (p) => [p.no],
    "http.request.method": (p) => (p.proto === "HTTP" && p.info.match(/^(GET|POST)\b/) || []).slice(0, 1),
  };
  const protocols = {
    frame: () => true, eth: () => true, ip: isIp,
    arp: (p) => p.proto === "ARP", tcp: (p) => !!p.tcp, udp: (p) => !!p.udp,
    dns: (p) => p.proto === "DNS", http: (p) => p.proto === "HTTP", ftp: (p) => p.proto === "FTP",
  };
  const bytes = (p) => `${p.info}\n${p.data || ""}`;
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  // Returns a test for one packet, or throws when the filter isn't valid
  function compile(text) {
    const tokens = [];
    const pattern = /\s*(?:("[^"]*")|(==|!=|>=|<=|&&|\|\||[()!<>])|([\w.:-]+))/y;
    const source = text.trim();
    while (pattern.lastIndex < source.length) {
      const m = pattern.exec(source);
      if (!m) throw new Error("bad character");
      tokens.push(m[1] ? { text: m[1].slice(1, -1), quoted: true } : { text: m[2] || m[3], word: !!m[3] });
    }
    const words = { "&&": "and", "||": "or", "!": "not", eq: "==", ne: "!=", gt: ">", lt: "<", ge: ">=", le: "<=" };
    let at = 0;
    const peek = () => tokens[at] && !tokens[at].quoted ? words[tokens[at].text] || tokens[at].text : undefined;
    const take = (what) => peek() === what && !!++at;
    const any = () => { let a = all(); while (take("or")) { const l = a, r = all(); a = (p) => l(p) || r(p); } return a; };
    const all = () => { let a = one(); while (take("and")) { const l = a, r = one(); a = (p) => l(p) && r(p); } return a; };
    function one() {
      if (take("not")) { const inner = one(); return (p) => !inner(p); }
      if (take("(")) { const inner = any(); if (!take(")")) throw new Error("unclosed"); return inner; }
      const token = tokens[at++];
      if (!token || token.quoted) throw new Error("field expected");
      const name = token.text;
      const isField = own(fields, name), isProtocol = own(protocols, name);
      if (!isField && !isProtocol) throw new Error("unknown field");
      if (take("contains")) {
        const value = tokens[at++];
        if (!value || !(value.quoted || value.word) || !value.text || !isProtocol) throw new Error("text expected");
        found.push(value.text);
        return (p) => protocols[name](p) && bytes(p).includes(value.text);
      }
      const op = peek();
      if (!["==", "!=", ">", "<", ">=", "<="].includes(op)) return isField ? (p) => fields[name](p).length > 0 : protocols[name];
      at++;
      const value = tokens[at++];
      if (!isField || !value || !(value.quoted || value.word)) throw new Error("value expected");
      const isText = name.startsWith("ip.") || name.startsWith("http.");
      if (name.startsWith("ip.") && !/^(\d{1,3}\.){3}\d{1,3}$/.test(value.text)) throw new Error("address expected");
      if (!isText && !/^\d+$/.test(value.text)) throw new Error("number expected");
      if (isText && op !== "==" && op !== "!=") throw new Error("not comparable here");
      const want = isText ? value.text : Number(value.text);
      const test = { "==": (v) => v === want, "!=": (v) => v !== want, ">": (v) => v > want, "<": (v) => v < want, ">=": (v) => v >= want, "<=": (v) => v <= want }[op];
      return (p) => { const v = fields[name](p); return v.length > 0 && (op === "!=" ? v.every(test) : v.some(test)); };
    }
    const found = [];
    const test = any();
    if (at < tokens.length) throw new Error("unexpected text");
    return { test, found };
  }

  const input = document.getElementById("packet-filter");
  const bar = document.querySelector(".packet-bar");
  const count = document.getElementById("packet-count");
  const body = document.querySelector(".packet-list tbody");
  const picks = document.querySelector(".packet-picks");
  const rows = packets.map((p) => {
    const row = body.insertRow();
    [p.no, p.src, p.dst, p.proto, p.info].forEach((value) => { row.insertCell().textContent = value; });
    return row;
  });

  function marked(target, text, word) {
    target.textContent = "";
    text.split(word).forEach((part, i) => {
      if (i) { const m = document.createElement("mark"); m.textContent = word; target.append(m); }
      target.append(part);
    });
  }

  function apply() {
    const text = input.value.trim();
    picks.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === text)));
    let filter = { test: () => true, found: [] };
    let valid = true;
    try { if (text) filter = compile(text); } catch (e) { valid = false; }
    bar.className = `packet-bar${text ? (valid ? " ok" : " bad") : ""}`;
    input.setAttribute("aria-invalid", String(!valid));
    if (!valid) { count.textContent = "Not valid"; return; } // keep the last good list, as Wireshark does
    let shown = 0;
    packets.forEach((p, i) => {
      const show = filter.test(p);
      rows[i].hidden = !show;
      if (!show) return;
      shown++;
      const cell = rows[i].cells[4];
      const word = filter.found.find((w) => bytes(p).includes(w));
      if (!word) { cell.textContent = p.info; return; }
      marked(cell, p.info, word);
      if (p.data && p.data.includes(word)) {
        const code = document.createElement("code");
        marked(code, p.data, word);
        cell.append(code);
      }
    });
    count.textContent = `${shown} of ${packets.length}`;
    document.querySelector(".packet-list").scrollTop = 0;
  }
  input.addEventListener("input", apply);
  picks.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    input.value = input.value.trim() === button.textContent ? "" : button.textContent;
    apply();
  });
  apply();
})();
