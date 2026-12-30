// The booking rules from ParkPal's code, without the wallet: one-hour slots,
// two cars per hour, 0.015 SOL an hour. The other cars are made up.
(function () {
  const lot = document.getElementById("bays");
  const receipt = document.getElementById("receipt");
  const pay = document.getElementById("pay");
  if (!lot) return;
  const PRICE = 0.015;
  const LIMIT = 2;
  const COLORS = ["#c9ced4", "#7fa3c7", "#d0a24c", "#b5594f"];
  const taken = [0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 1, 1, 2, 1, 0, 1, 1, 2, 2, 1, 0, 0, 0, 0];
  let chosen = [];
  let booked = false;

  // Same sum as ConvertIDtoParking in the ParkPal client.
  function bayCode(id) {
    const sum = id.split("").reduce(function (total, letter) {
      return total + letter.charCodeAt(0);
    }, 0);
    return String.fromCharCode((sum % 26) + 65) + String(sum).slice(0, 2);
  }

  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, function (digit) {
      return (digit ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (digit / 4)))).toString(16);
    });
  }

  const bays = taken.map(function (cars, hour) {
    const bay = document.createElement("button");
    bay.type = "button";
    bay.className = "bay";
    bay.addEventListener("click", function () {
      if (booked) {
        booked = false;
        chosen = [];
      }
      chosen = chosen.includes(hour)
        ? chosen.filter(function (item) { return item !== hour; })
        : chosen.concat(hour);
      update();
    });
    lot.append(bay);
    return bay;
  });

  function update() {
    bays.forEach(function (bay, hour) {
      const yours = chosen.includes(hour);
      const left = LIMIT - taken[hour];
      bay.replaceChildren(String(hour));
      for (let i = 0; i < taken[hour] + (yours ? 1 : 0); i += 1) {
        const car = document.createElement("span");
        const mine = i === taken[hour];
        car.className = mine ? "car yours" : "car";
        if (!mine) car.style.setProperty("--car", COLORS[(hour + i * 3) % COLORS.length]);
        bay.append(car);
      }
      bay.disabled = left === 0;
      bay.setAttribute("aria-pressed", String(yours));
      bay.setAttribute("aria-label", hour + ":00 to " + (hour + 1) + ":00, " +
        (left === 0 ? "full" : yours ? "chosen" : left + " left"));
    });
    const total = Number((chosen.length * PRICE).toFixed(3));
    pay.disabled = booked || chosen.length === 0;
    if (booked) return;
    receipt.textContent = chosen.length
      ? chosen.length + (chosen.length === 1 ? " hour, " : " hours, ") + total + " SOL"
      : "Pick an hour with a free space.";
  }

  pay.addEventListener("click", function () {
    booked = true;
    update();
    receipt.textContent = "Booked. Please park at " + bayCode(newId()) + ". (Nothing was paid.)";
  });

  update();
})();
