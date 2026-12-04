(function(){
  // Order module for the English edition (/en/book/): Loosen the Grip, Hold the Course (ISBN 9789083392295).
  // Same dates as the Dutch edition: pre-order now, published on LAUNCH, introductory price until the day before PROMO_END.
  // Orders reach LeadingIT marked as edition "UK" (see the Google script).
  var REGULAR = 34.95;                       // regular price incl. VAT
  var PROMO = 29.95;                         // introductory price
  var LAUNCH = new Date(2027, 1, 10);        // 10 February 2027 (months count from 0)
  var PROMO_END = new Date(2027, 4, 11);     // introductory price until 10 May 2027
  var SHIP = { NL: 0, BE: 5.00, LU: 5.00 };  // shipping per order
  var COUNTRY = { NL: "the Netherlands", BE: "Belgium", LU: "Luxembourg" };
  var MAX_QTY = 99;
  var TIERS = [ { min: 30, pct: 10 }, { min: 10, pct: 5 } ];

  // Testing: ?datum=2027-02-11 on the page simulates another day.
  var today = new Date(), m = /[?&]datum=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
  if (m) today = new Date(+m[1], +m[2] - 1, +m[3], 12);
  var prelaunch = today < LAUNCH, promo = today < PROMO_END;
  var PRICE = promo ? PROMO : REGULAR;

  var $ = function(id){ return document.getElementById(id); };
  var each = function(sel, fn){ Array.prototype.forEach.call(document.querySelectorAll(sel), fn); };
  var euro = function(n){ var p = n.toFixed(2).split("."); return "€" + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + p[1]; };
  var round2 = function(x){ return Math.round(x * 100) / 100; };

  each("[data-price-now]", function(el){ el.textContent = euro(PRICE); });
  each("[data-price-was], [data-promo-note]", function(el){ el.hidden = !promo; });
  each("[data-prelaunch]", function(el){ el.hidden = !prelaunch; });
  each("[data-postlaunch]", function(el){ el.hidden = prelaunch; });
  each("[data-badge]", function(el){
    el.textContent = prelaunch ? "Published 10 February 2027 · Pre-order now"
      : (promo ? "Available now · Introductory price until 10 May 2027" : "Available now");
  });
  each("[data-cta]", function(el){ el.textContent = prelaunch ? "Pre-order now" : "Order the book"; });
  each("[data-order-eyebrow]", function(el){ el.textContent = prelaunch ? "Pre-order" : "Order"; });
  each("[data-price-box]", function(el){
    el.setAttribute("aria-label", "Price: " + euro(PRICE).replace("€", "") + " euros" +
      (promo ? ", introductory price until 10 May 2027, then 34.95 euros" : "") + ", including shipping within the Netherlands");
  });

  var form = $("order-form");
  if (!form) return;
  var qty = $("f-aantal"), land = $("f-land"), lev = $("f-levering");
  var BTN_TEXT = prelaunch ? "Place pre-order" : "Place order";
  var btn = $("submit-btn"), msg = $("form-msg");
  btn.textContent = BTN_TEXT;

  function clampQty(){ var n = parseInt(qty.value, 10); if (isNaN(n) || n < 1) n = 1; if (n > MAX_QTY) n = MAX_QTY; return n; }
  function shipping(){ return lev.value === "verzenden"; }
  function calc(){
    var n = clampQty(), pct = 0;
    for (var i = 0; i < TIERS.length; i++) if (n >= TIERS[i].min) { pct = TIERS[i].pct; break; }
    var cc = SHIP.hasOwnProperty(land.value) ? land.value : "NL";
    var ship = shipping() ? SHIP[cc] : 0;
    var books = round2(n * PRICE), disc = round2(books * pct / 100);
    return { n: n, pct: pct, books: books, disc: disc, ship: ship, total: round2(books - disc + ship), cc: cc, country: COUNTRY[cc] };
  }
  function update(){
    var c = calc(), need = shipping();
    $("address-fields").hidden = !need;
    each("#address-fields input", function(el){ el.required = need; });
    $("c-books-label").textContent = c.n + " × " + euro(PRICE);
    $("c-books").textContent = euro(c.books);
    $("c-disc-row").hidden = c.pct === 0;
    $("c-disc-label").textContent = "Volume discount " + c.pct + "%";
    $("c-disc").textContent = "− " + euro(c.disc);
    $("c-ship-label").textContent = need ? "Shipping " + c.country.replace(/^the /, "") : "Handed over in person";
    $("c-ship").textContent = c.ship ? euro(c.ship) : (need ? "included" : "free");
    $("f-total").textContent = euro(c.total);
    var hint = $("qty-hint");
    if (c.n >= 6 && c.n < 10) hint.innerHTML = "<b>" + (10 - c.n) + "</b> more " + (10 - c.n === 1 ? "copy" : "copies") + " for a 5% volume discount.";
    else if (c.n >= 20 && c.n < 30) hint.innerHTML = "<b>" + (30 - c.n) + "</b> more " + (30 - c.n === 1 ? "copy" : "copies") + " for a 10% volume discount.";
    else if (c.n === MAX_QTY) hint.innerHTML = "100 or more? <a href=\"#contact\">Get in touch</a> for a quote.";
    else hint.textContent = "Volume discount: 5% from 10 copies, 10% from 30 copies.";
  }
  $("qty-min").addEventListener("click", function(){ qty.value = Math.max(1, clampQty() - 1); update(); });
  $("qty-plus").addEventListener("click", function(){ qty.value = Math.min(MAX_QTY, clampQty() + 1); update(); });
  qty.addEventListener("input", update);
  qty.addEventListener("blur", function(){ qty.value = clampQty(); update(); });
  [land, lev].forEach(function(el){ el.addEventListener("change", update); });
  update();

  // Mobile number: international format and a mobile number (libphonenumber if loaded)
  var tel = $("f-tel");
  function isMobile(raw){
    var d = raw.replace(/[\s\-().]/g, "");
    if (/^06\d{8}$/.test(d)) d = "+31" + d.slice(1);
    if (/^00\d/.test(d)) d = "+" + d.slice(2);
    if (!/^\+\d{8,15}$/.test(d)) return false;
    var L = window.libphonenumber;
    if (L && L.parsePhoneNumberFromString) {
      var pn = L.parsePhoneNumberFromString(d);
      if (!pn || !pn.isValid()) return false;
      var t = pn.getType();
      return t === "MOBILE" || t === "FIXED_LINE_OR_MOBILE";
    }
    if (d.indexOf("+31") === 0) return /^\+31(6\d{8}|97\d{9})$/.test(d);
    return true;
  }
  function checkTel(){ var raw = tel.value.trim(); tel.setCustomValidity(raw && !isMobile(raw) ? "Invalid mobile number" : ""); }
  tel.addEventListener("input", checkTel);

  function val(id){ return $(id).value.trim(); }
  function vatNr(){ return val("f-btw").replace(/[\s.\-]/g, "").toUpperCase(); }
  function deliveryText(){
    var d = shipping() ? "ship to " + val("f-adres") + ", " + val("f-postcode") + " " + val("f-plaats") + ", " + calc().country : "hand over in person (by arrangement)";
    return prelaunch ? d + " (after publication on 10 February 2027)" : d;
  }
  function orderText(){
    var c = calc();
    return [
      "Order: Loosen the Grip, Hold the Course (English edition, premium hardcover)" + (prelaunch ? " – PRE-ORDER" : ""),
      "Copies: " + c.n + " × " + euro(PRICE) + " = " + euro(c.books),
      c.pct ? "Volume discount " + c.pct + "%: − " + euro(c.disc) : "Volume discount: none",
      "Shipping: " + (shipping() ? (c.ship ? euro(c.ship) + " (" + c.country + ")" : "included (Netherlands)") : "none (handed over in person)"),
      "Total: " + euro(c.total),
      "Delivery: " + deliveryText(),
      "",
      "Name: " + val("f-naam"),
      "E-mail: " + val("f-email"),
      "Mobile: " + val("f-tel"),
      "Organisation: " + (val("f-org") || "-"),
      "VAT number: " + (vatNr() || "-"),
      "Comments: " + (val("f-opm") || "-")
    ].join("\n");
  }

  function showError(text){
    msg.className = "form-msg err"; msg.hidden = false; msg.innerHTML = "";
    var p = document.createElement("p");
    p.innerHTML = "<strong>Please note: your order has <em>not</em> reached us yet.</strong> Sending it automatically failed. Click <strong>Open in e-mail</strong> and send the message, or send the details below to info@leadingit.nl, and we will still process your order.";
    var pre = document.createElement("pre"); pre.textContent = text;
    var actions = document.createElement("div"); actions.className = "actions";
    var mail = document.createElement("a"); mail.className = "btn btn-navy";
    mail.href = "mailto:info@leadingit.nl?subject=" + encodeURIComponent("Book order (English edition) – " + val("f-naam")) + "&body=" + encodeURIComponent(text);
    mail.textContent = "Open in e-mail";
    var copy = document.createElement("button"); copy.type = "button"; copy.className = "btn btn-gold"; copy.textContent = "Copy order";
    copy.addEventListener("click", function(){
      try { navigator.clipboard.writeText(text).then(function(){ copy.textContent = "Copied"; }, selectPre); } catch(e){ selectPre(); }
    });
    function selectPre(){ var r = document.createRange(); r.selectNodeContents(pre); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = "Text selected – copy with Ctrl/Cmd+C"; }
    actions.appendChild(mail); actions.appendChild(copy);
    msg.appendChild(p); msg.appendChild(pre); msg.appendChild(actions);
  }

  form.addEventListener("submit", function(e){
    e.preventDefault();
    msg.hidden = true;
    checkTel(); update();
    if (!form.checkValidity()) {
      var first = form.querySelector(":invalid");
      msg.className = "form-msg err"; msg.hidden = false;
      msg.textContent = first && first.id === "f-akkoord" ? "Please tick the box to confirm your order."
        : (first && first.id === "f-tel" ? "Please enter a mobile number, for example +31 6 12345678. Landline numbers will not work, because the payment request is sent to this number."
        : "Please fill in the required fields: name, a valid e-mail address, your mobile number" + (shipping() ? " and your address." : "."));
      if (first) first.focus();
      return;
    }
    if (form._honey.value) return; // spam
    var c = calc(), n = c.n, text = orderText();
    var payload = {
      _subject: "[UK] " + (prelaunch ? "Voorbestelling Engelse editie – " : "Bestelling Engelse editie – ") + n + "x – " + val("f-naam"),
      _template: "table",
      _replyto: val("f-email"),
      _autoresponse: "Thank you for your " + (prelaunch ? "pre-order" : "order") + " of Loosen the Grip, Hold the Course (" + n + "x, total " + euro(c.total) + "). You will shortly receive a payment request on your mobile number and an invoice by e-mail." + (prelaunch ? " The book is published on 10 February 2027." : "") + " Questions? E-mail info@leadingit.nl. Kind regards, Raymond Koppe",
      editie: "UK – Engelse editie",
      boek: "Loosen the Grip, Hold the Course (premium hardcover, ISBN 9789083392295)",
      soort: prelaunch ? "Voorbestelling" : "Bestelling",
      aantal: n, prijs_per_stuk: euro(PRICE) + (promo ? " (introductory price)" : ""), subtotaal: euro(c.books),
      staffelkorting: c.pct ? c.pct + "% (− " + euro(c.disc) + ")" : "none",
      verzendkosten: shipping() ? (c.ship ? euro(c.ship) + " (" + c.country + ")" : "included (Netherlands)") : "none (in person)",
      totaal: euro(c.total),
      levering: deliveryText(),
      naam: val("f-naam"), email: val("f-email"), mobiel: val("f-tel"), organisatie: val("f-org"), btw_nummer: vatNr(), opmerking: val("f-opm"),
      // structured data for the Google script (which recalculates the price itself)
      _type: "bestelling",
      _data: { editie: "UK", aantal: n, levering: lev.value, land: c.cc, adres: val("f-adres"), postcode: val("f-postcode"), plaats: val("f-plaats") }
    };
    btn.disabled = true; btn.textContent = "Sending…";
    var done = false, buyer = val("f-naam");
    var slow = setTimeout(function(){
      if (done) return;
      msg.className = "form-msg"; msg.hidden = false;
      msg.textContent = "Your order is being sent. This can take a moment; please keep this page open and do not submit the form again.";
    }, 10000);
    var veryslow = setTimeout(function(){
      if (done) return;
      msg.className = "form-msg"; msg.hidden = false;
      msg.textContent = "Sending is taking longer than usual. Your order will probably still arrive; please do not submit the form again. If you have not received a confirmation within an hour, e-mail info@leadingit.nl.";
    }, 90000);
    function finish(){ done = true; clearTimeout(slow); clearTimeout(veryslow); btn.disabled = false; btn.textContent = BTN_TEXT; }
    window.leadingitSend(payload)
      .then(function(res){
        finish();
        var nr = res && res.ordernummer ? " (order number " + res.ordernummer + ")" : "";
        msg.className = "form-msg ok"; msg.hidden = false;
        msg.textContent = "Thank you, " + buyer + "! Your " + (prelaunch ? "pre-order" : "order") + nr + " of " + n + " " + (n === 1 ? "copy" : "copies") + " (" + euro(c.total) + ") has been received." +
          (res && res.bevestiging ? " You will receive a confirmation by e-mail shortly." : "") + " You will receive a payment request on your mobile number and an invoice by e-mail.";
        form.reset(); update();
      })
      .catch(function(err){
        finish();
        if (window.console) console.warn("Order form not sent:", err && err.message);
        showError(text);
      });
  });
})();
