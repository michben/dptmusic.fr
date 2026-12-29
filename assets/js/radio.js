/* Radio DPT — lecteur « radio » en boucle (pas besoin d'y toucher).
 *
 * Joue en continu : une annonce de la station, puis pour chaque morceau une pub
 * mise en scène qui l'annonce (une différente à chaque passage) et un extrait
 * de 20 à 30 secondes, dans un ordre mélangé.
 * Les fichiers et la liste viennent de assets/data/radio.json (fabriqué par
 * scripts/radio/build-radio.py) ; titres, pochettes et liens viennent de
 * assets/data/tracks.json.
 *
 * Les navigateurs interdisent de lancer du son sans un geste du visiteur :
 * la radio démarre au clic sur « Écouter la radio ». Si le visiteur change de
 * page, elle reprend là où elle en était (ou propose « Reprendre » si le
 * navigateur bloque la reprise automatique).
 */
(function () {
  "use strict";

  var STORE = "dpt-radio";
  var IDENT_EVERY = 4; // jingle de la station tous les 4 morceaux

  var state = load() || {};
  var tracks = [];   // morceaux jouables, enrichis avec tracks.json
  var idents = []; // annonces de la station
  var audio = new Audio();
  audio.preload = "auto";
  var preloader = new Audio();
  preloader.preload = "auto";
  var ui = {};
  var playing = false;

  function load() {
    try { return JSON.parse(sessionStorage.getItem(STORE)); } catch (e) { return null; }
  }
  function save() {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({
        on: playing, order: state.order, pos: state.pos, step: state.step,
        count: state.count, cycle: state.cycle, seed: state.seed, time: audio.currentTime || 0, muted: audio.muted
      }));
    } catch (e) { /* stockage indisponible : la radio repartira du début */ }
  }

  function shuffle(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(i);
    for (var j = n - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var t = a[j]; a[j] = a[k]; a[k] = t;
    }
    return a;
  }

  /* --- Programme : ident → (jingle → extrait) × N → ident … -------------- */

  function current() {
    // La scène change à chaque morceau diffusé, à partir d'un point de départ tiré
    // au hasard pour chaque visiteur : on les entend toutes avant d'en réentendre une.
    var seed = state.seed || 0;
    if (state.step === "ident") {
      return { kind: "ident", src: idents[(seed + Math.floor((state.count || 0) / IDENT_EVERY)) % idents.length], track: null };
    }
    var i = state.order[state.pos];
    var tr = tracks[i];
    var src = tr.extract;
    if (state.step === "jingle") src = tr.jingles[(seed + (state.count || 0)) % tr.jingles.length];
    return { kind: state.step, src: src, track: tr };
  }

  function advance() {
    if (state.step === "ident") {
      state.step = "jingle";
    } else if (state.step === "jingle") {
      state.step = "extract";
    } else {
      state.count = (state.count || 0) + 1;
      state.pos++;
      if (state.pos >= state.order.length) {
        var last = state.order[state.order.length - 1];
        state.order = shuffle(tracks.length);
        // évite de rejouer deux fois de suite le même morceau
        if (state.order.length > 1 && state.order[0] === last) state.order.push(state.order.shift());
        state.pos = 0;
        state.cycle = (state.cycle || 0) + 1;
      }
      state.step = idents.length && state.count % IDENT_EVERY === 0 ? "ident" : "jingle";
    }
  }

  function nextSrc() {
    var saved = { pos: state.pos, step: state.step, count: state.count, cycle: state.cycle, order: state.order.slice() };
    advance();
    var src = current().src;
    state.pos = saved.pos; state.step = saved.step; state.count = saved.count; state.cycle = saved.cycle; state.order = saved.order;
    return src;
  }

  function playCurrent(startAt) {
    var seg = current();
    audio.src = seg.src;
    if (startAt) {
      audio.addEventListener("loadedmetadata", function seek() {
        audio.removeEventListener("loadedmetadata", seek);
        if (startAt < audio.duration - 0.5) audio.currentTime = startAt;
      });
    }
    render();
    var p = audio.play();
    // précharge le segment suivant pour enchaîner sans blanc
    preloader.src = nextSrc();
    return p && p.then ? p : Promise.resolve();
  }

  function start(startAt) {
    playing = true;
    render();
    var resumable = !startAt && audio.src && !audio.ended && audio.currentTime > 0;
    var p = resumable ? (audio.play() || Promise.resolve()) : playCurrent(startAt);
    return p.then(function () { save(); }, function () {
      playing = false;
      ui.root.classList.add("is-blocked");
      render();
      save();
    });
  }

  function pause() {
    playing = false;
    audio.pause();
    render();
    save();
  }

  function skip() {
    // « Suivant » saute directement au jingle du morceau d'après
    if (state.step !== "ident") state.step = "extract";
    advance();
    if (state.step === "ident") advance();
    playing = true;
    playCurrent().catch(function () {});
    save();
  }

  audio.addEventListener("ended", function () {
    advance();
    playCurrent().catch(function () {});
    save();
  });
  audio.addEventListener("error", function () {
    // fichier manquant : on passe au suivant plutôt que de s'arrêter
    if (!playing) return;
    setTimeout(function () { advance(); playCurrent().catch(function () {}); }, 400);
  });
  audio.addEventListener("timeupdate", function () {
    if (ui.bar && audio.duration) ui.bar.style.transform = "scaleX(" + (audio.currentTime / audio.duration) + ")";
  });
  window.addEventListener("pagehide", save);

  // Si une vidéo (mini clip) démarre, la radio se met en pause.
  document.addEventListener("play", function (e) {
    if (e.target !== audio && e.target !== preloader && playing && e.target.tagName === "VIDEO" && !e.target.muted) pause();
  }, true);

  /* --- Interface ----------------------------------------------------------- */

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l9 6-9 6zM16 6h2v12h-2z"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z"/></svg>';

  function build() {
    ui.cover = el("img", { "class": "radio-cover", alt: "", width: "56", height: "56" });
    ui.label = el("span", { "class": "radio-label" }, ["Radio DPT"]);
    ui.title = el("span", { "class": "radio-title" });
    ui.link = el("a", { "class": "radio-link", href: "music.html" }, ["Écouter en entier"]);
    ui.bar = el("span", { "class": "radio-bar" });
    ui.toggle = el("button", { "class": "radio-btn radio-toggle", type: "button" });
    ui.next = el("button", { "class": "radio-btn", type: "button", "aria-label": "Morceau suivant", title: "Morceau suivant" });
    ui.next.innerHTML = ICON_NEXT;
    ui.close = el("button", { "class": "radio-btn radio-close", type: "button", "aria-label": "Fermer la radio", title: "Fermer la radio" });
    ui.close.innerHTML = ICON_CLOSE;

    ui.launch = el("button", { "class": "radio-launch", type: "button" }, [
      el("span", { "class": "radio-live", "aria-hidden": "true" }),
      el("span", { "class": "radio-launch-text" }, ["Écouter la radio"])
    ]);

    ui.panel = el("div", { "class": "radio-panel" }, [
      ui.cover,
      el("div", { "class": "radio-info" }, [
        el("span", { "class": "radio-onair" }, [el("span", { "class": "radio-live", "aria-hidden": "true" }), ui.label]),
        ui.title,
        ui.link
      ]),
      el("div", { "class": "radio-actions" }, [ui.toggle, ui.next, ui.close]),
      el("span", { "class": "radio-progress", "aria-hidden": "true" }, [ui.bar])
    ]);

    ui.root = el("aside", { "class": "radio", "aria-label": "Radio DPT", "aria-live": "polite" }, [ui.launch, ui.panel]);
    document.body.appendChild(ui.root);

    ui.launch.addEventListener("click", function () {
      ui.root.classList.remove("is-blocked");
      ui.root.classList.add("is-open");
      start(state.resumeAt || 0);
      state.resumeAt = 0;
    });
    ui.toggle.addEventListener("click", function () { playing ? pause() : start(); });
    ui.next.addEventListener("click", skip);
    // La bulle de l'avatar, sur l'accueil, lance ou coupe la radio.
    document.addEventListener("dpt-radio:basculer", function () {
      (ui.root.classList.contains("is-open") ? ui.toggle : ui.launch).click();
    });
    ui.close.addEventListener("click", function () {
      pause();
      ui.root.classList.remove("is-open");
      render();
    });
  }

  function render() {
    if (!ui.root) return;
    var seg = current();
    var tr = seg.track;
    ui.root.classList.toggle("is-playing", playing);
    ui.toggle.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    ui.toggle.setAttribute("aria-label", playing ? "Mettre la radio en pause" : "Lancer la radio");
    ui.toggle.title = ui.toggle.getAttribute("aria-label");
    var resume = ui.root.classList.contains("is-blocked") || (state.wasOn && !playing && !ui.root.classList.contains("is-open"));
    ui.launch.querySelector(".radio-launch-text").textContent = resume ? "Reprendre la radio" : "Écouter la radio";

    if (tr) {
      ui.cover.classList.remove("is-logo");
      ui.cover.src = tr.cover || "assets/img/covers/placeholder.jpg";
      ui.cover.alt = "Pochette de « " + tr.title + " »";
      ui.label.textContent = seg.kind === "jingle" ? "Radio DPT · À suivre" : "Radio DPT · En direct";
      ui.title.textContent = tr.title;
      ui.link.href = tr.mainLink || "music.html";
      ui.link.target = tr.mainLink ? "_blank" : "";
      ui.link.rel = tr.mainLink ? "noopener" : "";
      ui.link.hidden = false;
    } else {
      ui.cover.classList.add("is-logo");
      ui.cover.src = "assets/img/logo.png";
      ui.cover.alt = "";
      ui.label.textContent = "Radio DPT · En direct";
      ui.title.textContent = "Que des sons de DPT";
      ui.link.hidden = true;
    }

    // Prévient le décor du site (assets/js/effets.js) de ce qui passe à l'antenne.
    window.dptRadio = { playing: playing, kind: seg.kind, track: tr, src: seg.src, audio: audio };
    document.dispatchEvent(new CustomEvent("dpt-radio", { detail: window.dptRadio }));

    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: tr ? tr.title : "Radio DPT",
        artist: tr ? (tr.artist || "DPT") : "DPT",
        album: "Radio DPT",
        artwork: tr && tr.cover ? [{ src: new URL(tr.cover, document.baseURI).href, sizes: "512x512", type: "image/jpeg" }] : []
      });
    }
  }

  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("play", function () { start(); });
      navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("nexttrack", skip);
    } catch (e) { /* navigateur sans ces commandes */ }
  }

  /* --- Démarrage ------------------------------------------------------------ */

  function getJSON(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(url);
      return r.json();
    });
  }

  Promise.all([getJSON("assets/data/radio.json"), getJSON("assets/data/tracks.json")]).then(function (res) {
    var radio = res[0], all = res[1] || [];
    var byId = {};
    all.forEach(function (t) { byId[t.id] = t; });
    tracks = (radio.tracks || []).filter(function (r) {
      return byId[r.id] && r.extract && r.jingles && r.jingles.length;
    }).map(function (r) {
      var t = byId[r.id];
      return { id: r.id, jingles: r.jingles, extract: r.extract, title: t.title, artist: t.artist,
               cover: t.cover, mainLink: t.mainLink };
    });
    if (!tracks.length) return; // rien à diffuser : pas de bouton
    idents = radio.idents || [];

    var valid = state.order && state.order.length === tracks.length && state.pos < tracks.length;
    if (!valid) {
      state = { order: shuffle(tracks.length), pos: 0, step: idents.length ? "ident" : "jingle", count: 0, cycle: 0,
                seed: Math.floor(Math.random() * 1000) };
    } else {
      state.wasOn = state.on;
      if (state.on) state.resumeAt = state.time;
    }
    audio.muted = !!state.muted;
    build();
    render();

    // Le visiteur écoutait sur la page précédente : on tente de reprendre.
    if (state.wasOn) {
      ui.root.classList.add("is-open");
      start(state.resumeAt || 0).then(function () {
        if (!playing) ui.root.classList.remove("is-open");
        else state.resumeAt = 0;
        render();
      });
    }
  }).catch(function () { /* pas de radio.json : pas de radio */ });
})();
