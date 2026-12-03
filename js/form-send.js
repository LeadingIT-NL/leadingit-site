/* Versturen van formulieren (bestellingen en reviews) van leadingit.nl.
 * 1. Eerst naar het eigen Google-script (Apps Script): zet de inzending in de Google Sheet,
 *    stuurt de koper een bevestigingsmail en Raymond een melding.
 * 2. Lukt dat niet: via Web3Forms (als er een sleutel is ingevuld).
 * 3. Lukt dat niet: via FormSubmit.
 * 4. Lukt ook dat niet: de pagina toont de reservemelding (mailen/kopiëren).
 */
(function(){
  var GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzDmwGh48mZ7HTRL0UJW_JyTE5EX6o8kKkVX25M2W9ojS00fF47EVPIDXdMCBAhZ0Q/exec";   // eindigt op /exec
  var WEB3FORMS_KEY = "VUL-HIER-JE-WEB3FORMS-ACCESS-KEY-IN";              // optioneel
  var FORMSUBMIT = "https://formsubmit.co/ajax/info@leadingit.nl";

  function filled(v){ return v && v.indexOf("VUL-HIER") !== 0; }
  function strip(payload){ var o = {}; Object.keys(payload).forEach(function(k){ if (k.charAt(0) !== "_") o[k] = payload[k]; }); return o; }
  function readJson(r){
    return r.json().catch(function(){ return {}; }).then(function(j){
      if (!r.ok || String(j.success) !== "true") throw new Error((j && (j.message || j.error)) || ("HTTP " + r.status));
      return j;
    });
  }

  function viaGoogle(payload){
    if (!filled(GOOGLE_SCRIPT_URL)) return Promise.reject(new Error("Google-script nog niet ingesteld"));
    // Platte tekst = 'simple request': geen CORS-preflight, werkt met Apps Script.
    var body = JSON.stringify({ type: payload._type || "bestelling", subject: payload._subject, velden: strip(payload), data: payload._data || {}, honey: "" });
    return fetch(GOOGLE_SCRIPT_URL, { method: "POST", body: body }).then(readJson);
  }
  function viaWeb3Forms(payload){
    if (!filled(WEB3FORMS_KEY)) return Promise.reject(new Error("Web3Forms-sleutel niet ingevuld"));
    var body = strip(payload);
    body.access_key = WEB3FORMS_KEY; body.subject = payload._subject; body.from_name = "LeadingIT website"; body.replyto = payload._replyto;
    return fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(body) }).then(readJson);
  }
  function viaFormSubmit(payload){
    var body = {}; Object.keys(payload).forEach(function(k){ if (k !== "_type" && k !== "_data") body[k] = payload[k]; });
    return fetch(FORMSUBMIT, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(body) }).then(readJson);
  }
  function warn(name){ return function(err){ if (window.console) console.warn(name + " niet gelukt:", err && err.message); throw err; }; }

  window.leadingitSend = function(payload){
    return viaGoogle(payload).catch(warn("Google-script"))
      .catch(function(){ return viaWeb3Forms(payload).catch(warn("Web3Forms")); })
      .catch(function(){ return viaFormSubmit(payload).catch(warn("FormSubmit")); });
  };
})();
