/* ==========================================================================
   DPT — Mise en scène du site (pas besoin d'y toucher)

   - Accueil : l'avatar en géant au-dessus d'une ville, façon manga.
   - La ville est un égaliseur : quand la radio joue, les immeubles montent, les
     fenêtres s'allument, l'avatar bouge la tête et la couleur du décor suit la
     pochette du morceau.
   - Le même horizon apparaît en bas de toutes les pages.
   - Pochettes : elles s'inclinent sous la souris et lancent leur mini clip.

   Le son n'est jamais détourné : le fichier diffusé est analysé à part, puis lu
   en suivant la position du lecteur. La radio continue donc de marcher
   normalement, même écran éteint. Si ce fichier manque, le site reste complet.
   ========================================================================== */
(function () {
  "use strict";

  var CALME = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SOURIS = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var ECO = !!(navigator.connection && navigator.connection.saveData);
  var ENCRE = "#0b0b0d";
  var BANDES = 14;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function limite(v, a, b) { return v < a ? a : v > b ? b : v; }
  /* Hasard reproductible : la ville garde la même forme d'une image à l'autre. */
  function hasard(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------------------------------------------------------------------- */
  /* Couleur d'une pochette                                                   */
  /* ---------------------------------------------------------------------- */

  var couleurs = {};

  function luminance(r, g, b) {
    return [r, g, b].reduce(function (s, v, i) {
      v = v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      return s + v * [0.2126, 0.7152, 0.0722][i];
    }, 0);
  }
  function hslVersRgb(h, s, l) {
    var a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map(function (n) {
      var k = (n + h / 30) % 12;
      return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    });
  }

  /* Teinte dominante du décor (le centre, où se trouve le personnage, est ignoré),
     éclaircie jusqu'à ce qu'un texte noir s'y lise bien. */
  function couleurDe(src) {
    if (!src) return Promise.resolve(null);
    if (couleurs[src]) return couleurs[src];
    couleurs[src] = new Promise(function (ok) {
      var img = new Image();
      img.onerror = function () { ok(null); };
      img.onload = function () {
        try {
          var n = 40, c = document.createElement("canvas");
          c.width = c.height = n;
          var x = c.getContext("2d", { willReadFrequently: true });
          x.drawImage(img, 0, 0, n, n);
          var d = x.getImageData(0, 0, n, n).data, bacs = [], i;
          for (i = 0; i < 24; i++) bacs.push({ p: 0, s: 0 });
          for (i = 0; i < d.length; i += 4) {
            var px = (i / 4) % n, py = Math.floor(i / 4 / n);
            if (px > n * 0.27 && px < n * 0.73 && py > n * 0.25) continue;
            var r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
            var mx = Math.max(r, g, b), mn = Math.min(r, g, b), e = mx - mn;
            if (e < 0.06 || mx < 0.12) continue;
            var h = mx === r ? ((g - b) / e + 6) % 6 : mx === g ? (b - r) / e + 2 : (r - g) / e + 4;
            var bac = bacs[Math.floor(h * 4) % 24], p = e * Math.sqrt(mx);
            bac.p += p; bac.s += (e / mx) * p;
          }
          var top = 0;
          bacs.forEach(function (o, k) { if (o.p > bacs[top].p) top = k; });
          if (bacs[top].p < 4) return ok(null);
          var teinte = top * 15 + 7.5, sat = limite(bacs[top].s / bacs[top].p + 0.25, 0.7, 1), l = 0.5, rgb;
          do { rgb = hslVersRgb(teinte, sat, l); l += 0.02; } while (luminance.apply(null, rgb) < 0.34 && l < 0.85);
          ok("rgb(" + rgb.map(function (v) { return Math.round(v * 255); }).join(",") + ")");
        } catch (e2) { ok(null); }
      };
      img.src = src;
    });
    return couleurs[src];
  }

  /* ---------------------------------------------------------------------- */
  /* Écoute : spectre du fichier diffusé par la radio                         */
  /* ---------------------------------------------------------------------- */

  var radio = window.dptRadio || null;
  var analyses = {}, ordre = [];
  var FPS = 30, N = 1024, RATE = 22050;

  function fft(re, im) {
    var n = re.length, i, j = 0, k, len;
    for (i = 1; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; }
    }
    for (len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), m = len / 2;
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (k = 0; k < m; k++) {
          var a = i + k, b = a + m;
          var xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
          var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }

  function analyser(pcm) {
    var pas = RATE / FPS, total = Math.max(1, Math.floor(pcm.length / pas));
    var bornes = [], b, f, i;
    for (b = 0; b <= BANDES; b++) bornes.push(Math.max(b + 1, Math.round(45 * Math.pow(9000 / 45, b / BANDES) / (RATE / N))));
    var spectre = new Float32Array(total * BANDES), re = new Float32Array(N), im = new Float32Array(N);
    for (f = 0; f < total; f++) {
      var debut = Math.floor(f * pas) - N / 2;
      for (i = 0; i < N; i++) {
        re[i] = (pcm[debut + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
        im[i] = 0;
      }
      fft(re, im);
      for (b = 0; b < BANDES; b++) {
        var s = 0, fin = Math.max(bornes[b] + 1, bornes[b + 1]);
        for (i = bornes[b]; i < fin; i++) s += Math.sqrt(re[i] * re[i] + im[i] * im[i]);
        spectre[f * BANDES + b] = Math.sqrt(s / (fin - bornes[b]));
      }
    }
    // Chaque bande est ramenée entre 0 et 1 pour que toute la ville bouge.
    for (b = 0; b < BANDES; b++) {
      var col = [];
      for (f = 0; f < total; f++) col.push(spectre[f * BANDES + b]);
      col.sort(function (x, y) { return x - y; });
      var bas = col[Math.floor(total * 0.1)], haut = Math.max(bas + 0.02, col[Math.floor(total * 0.97)]);
      for (f = 0; f < total; f++) spectre[f * BANDES + b] = limite((spectre[f * BANDES + b] - bas) / (haut - bas), 0, 1);
    }
    // Coups de basse : montées franches du grave, au plus 4 par seconde.
    var coups = [], dernier = -99;
    function grave(k) { return k < 0 ? 0 : (spectre[k * BANDES] + spectre[k * BANDES + 1] + spectre[k * BANDES + 2]) / 3; }
    for (f = 0; f < total; f++) {
      var montee = grave(f) - Math.min(grave(f - 2), grave(f - 3));
      if (montee > 0.3 && f - dernier >= 8) { coups.push({ t: f / FPS, force: limite(montee, 0, 1) }); dernier = f; }
    }
    return { spectre: spectre, total: total, coups: coups };
  }

  function preparer(src) {
    if (!src || analyses[src] || ECO || CALME) return;
    var Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Ctx) return;
    analyses[src] = "en cours";
    ordre.push(src);
    if (ordre.length > 6) delete analyses[ordre.shift()];
    fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (buf) {
        return new Promise(function (ok, ko) { new Ctx(1, 1, RATE).decodeAudioData(buf, ok, ko); });
      })
      .then(function (a) { if (a.sampleRate === RATE) analyses[src] = analyser(a.getChannelData(0)); })
      .catch(function () { /* pas d'analyse : le décor garde son mouvement de repos */ });
  }

  /* État partagé par tous les décors, mis à jour à chaque image. */
  var son = { niveaux: new Float32Array(BANDES), force: 0, coup: 0, sens: 1, joue: false };
  var coupVu = -1, tempsVu = 0;

  function ecouter(t, dt) {
    var a = radio && radio.playing && analyses[radio.src], b;
    son.joue = !!(radio && radio.playing);
    var direct = a && a.spectre && !radio.audio.paused;
    var pos = direct ? radio.audio.currentTime : 0;
    var f = direct ? Math.min(a.total - 1, Math.floor(pos * FPS)) : 0, somme = 0;
    for (b = 0; b < BANDES; b++) {
      var cible = direct ? a.spectre[f * BANDES + b]
        : (son.joue ? 0.35 : 0.12) * (0.5 + 0.5 * Math.sin(t / 900 + b * 1.7));
      var v = son.niveaux[b];
      son.niveaux[b] = v + (cible - v) * Math.min(1, dt / (cible > v ? 45 : 170));
      somme += son.niveaux[b];
    }
    son.force = somme / BANDES;
    son.coup *= Math.exp(-dt / 130);
    if (direct) {
      if (pos < tempsVu - 0.2) coupVu = -1;
      tempsVu = pos;
      for (var i = coupVu + 1; i < a.coups.length && a.coups[i].t <= pos; i++) {
        coupVu = i;
        if (pos - a.coups[i].t < 0.15) { son.coup = 0.5 + a.coups[i].force * 0.5; son.sens = -son.sens; fort(a.coups[i].force); }
      }
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Dessins : lignes de vitesse et ville-égaliseur                           */
  /* ---------------------------------------------------------------------- */

  function toile(canvas) {
    var o = { c: canvas, x: canvas.getContext("2d"), l: 0, h: 0, visible: true, prochain: 0 };
    function taille() {
      var r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 1.75);
      o.l = canvas.offsetWidth || r.width; o.h = canvas.offsetHeight || r.height;
      canvas.width = Math.round(o.l * d); canvas.height = Math.round(o.h * d);
      o.x.setTransform(d, 0, 0, d, 0, 0);
      o.prochain = 0;
      if (o.dessine && o.l) o.dessine(o, 0);
    }
    new ResizeObserver(taille).observe(canvas);
    new IntersectionObserver(function (e) { o.visible = e[e.length - 1].isIntersecting; o.prochain = 0; }).observe(canvas);
    o.taille = taille;
    return o;
  }

  function lignes(o, t) {
    var x = o.x, l = o.l, h = o.h, i;
    var foyer = o.foyer ? o.foyer() : { x: l * 0.8, y: h * 0.45 };
    var R = Math.sqrt(l * l + h * h), tour = CALME ? 0 : t / 60000 * Math.PI;
    x.clearRect(0, 0, l, h);
    // Grands rayons clairs, en rotation lente.
    x.fillStyle = "rgba(255,255,255," + (0.16 + son.force * 0.12) + ")";
    x.beginPath();
    for (i = 0; i < 18; i++) {
      var a = tour + i / 18 * Math.PI * 2, e = Math.PI / 18 * (0.5 + son.coup * 0.25);
      x.moveTo(foyer.x, foyer.y);
      x.lineTo(foyer.x + Math.cos(a - e) * R, foyer.y + Math.sin(a - e) * R);
      x.lineTo(foyer.x + Math.cos(a + e) * R, foyer.y + Math.sin(a + e) * R);
    }
    x.fill();
    // Traits d'encre venus des bords ; jamais du côté du texte.
    var trame = Math.floor(t / 90);
    x.fillStyle = ENCRE;
    x.beginPath();
    for (i = 0; i < 90; i++) {
      var g = hasard(i + trame * 0.37), an = (i + g * 0.8) / 90 * Math.PI * 2;
      if (o.epargne && o.epargne(Math.cos(an), Math.sin(an))) continue;
      var bord = 1 / Math.max(Math.abs(Math.cos(an)) / (Math.cos(an) > 0 ? l - foyer.x : foyer.x), Math.abs(Math.sin(an)) / (Math.sin(an) > 0 ? h - foyer.y : foyer.y));
      var long = bord * (0.1 + 0.3 * hasard(i * 3.1 + trame) + son.coup * 0.22);
      var ep = 0.004 + 0.009 * hasard(i * 7.7);
      x.moveTo(foyer.x + Math.cos(an) * (bord - long), foyer.y + Math.sin(an) * (bord - long));
      x.lineTo(foyer.x + Math.cos(an - ep) * bord * 1.1, foyer.y + Math.sin(an - ep) * bord * 1.1);
      x.lineTo(foyer.x + Math.cos(an + ep) * bord * 1.1, foyer.y + Math.sin(an + ep) * bord * 1.1);
    }
    x.fill();
  }

  function ville(o, t) {
    var x = o.x, l = o.l, h = o.h, pas = limite(l / 22, 30, 62), n = Math.ceil(l / pas) + 2;
    x.clearRect(0, 0, l, h);
    for (var i = 0; i < n; i++) {
      var r = hasard(i + 1), larg = pas * (0.86 + r * 0.3), gx = i * pas - pas * 0.1;
      // Les graves au centre, les aigus vers les bords.
      var bande = Math.min(BANDES - 1, Math.floor(Math.abs(i / (n - 1) - 0.5) * 2 * BANDES));
      var niv = son.niveaux[bande];
      var haut = Math.round(h * (0.2 + 0.2 * r + niv * 0.52)), y = h - haut;
      x.fillStyle = ENCRE;
      x.fillRect(Math.round(gx), y, Math.ceil(larg), haut + 1);
      if (r > 0.72) x.fillRect(Math.round(gx + larg * 0.46), y - 16, 3, 16);
      else if (r < 0.24) x.fillRect(Math.round(gx + larg * 0.22), y - 7, Math.round(larg * 0.4), 8);
      // Fenêtres : de plus en plus nombreuses avec le son.
      var cols = larg > 40 ? 4 : 3, w = 5, ecart = (larg - cols * w) / (cols + 1), rang = 0;
      for (var fy = y + 9; fy < h - 12; fy += 13, rang++) {
        for (var k = 0; k < cols; k++) {
          var q = hasard(i * 31 + k * 7 + Math.round((h - fy) / 13) * 3.3 + Math.floor(t / 2600 + r * 9) * 0.01);
          if (q > 0.24 + niv * 0.6) continue;
          x.fillStyle = q < 0.05 ? "#fffbe9" : "#ffd23f";
          x.fillRect(Math.round(gx + ecart + k * (w + ecart)), Math.round(fy), w, 7);
        }
      }
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Accueil : l'avatar                                                       */
  /* ---------------------------------------------------------------------- */

  var scene = $("[data-scene]");
  var perso = scene && {
    figure: $(".scene-figure", scene), corps: $(".scene-corps", scene), tete: $(".scene-tete", scene),
    lettres: $$(".hero-title span", scene), bulle: $(".scene-bulle", scene)
  };
  var regard = { x: 0, y: 0, cx: 0, cy: 0 };

  function bouger(t, dt) {
    if (!perso || !perso.corps) return;
    var k = Math.min(1, dt / 160), c = son.coup, souffle = Math.sin(t / 1100);
    regard.x += (regard.cx - regard.x) * k;
    regard.y += (regard.cy - regard.y) * k;
    perso.figure.style.transform = "translate3d(" + (regard.x * 12).toFixed(2) + "px," + (regard.y * 6).toFixed(2) + "px,0)";
    perso.corps.style.transform = "scaleY(" + (1 + souffle * 0.003 + c * 0.012).toFixed(4) + ")";
    perso.tete.style.transform = "translate3d(0," + (c * 0.9 - souffle * 0.12).toFixed(3) + "%,0) rotate(" +
      (son.sens * c * 2 + regard.x * 1.2 + (son.joue ? 0 : Math.sin(t / 1700) * 0.6)).toFixed(3) + "deg)";
    perso.lettres.forEach(function (n, i) {
      n.style.transform = "translate3d(" + (-regard.x * 8).toFixed(2) + "px," + (-son.niveaux[i * 4] * (son.joue ? 7 : 2)).toFixed(2) + "%,0)";
    });
  }

  /* Onomatopées : au toucher, et de temps en temps sur un gros coup de basse. */
  var MOTS = ["BOUM !", "TCHAK !", "DπT !", "WOUAH !", "ENCORE !", "BAM !"], mot = 0, dernierMot = 0;
  function eclat(px, py) {
    if (!scene || CALME) return;
    var pts = [];
    for (var i = 0; i < 28; i++) {
      var r = i % 2 ? 34 : 44 + hasard(i + mot) * 6, a = i / 28 * Math.PI * 2;
      pts.push((50 + Math.cos(a) * r).toFixed(1) + "," + (50 + Math.sin(a) * r).toFixed(1));
    }
    var n = document.createElement("div");
    n.className = "eclat";
    n.setAttribute("aria-hidden", "true");
    n.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="' + pts.join(" ") + '"/></svg><span></span>';
    n.lastChild.textContent = MOTS[mot++ % MOTS.length];
    n.style.left = px + "px"; n.style.top = py + "px";
    n.style.setProperty("--biais", (hasard(mot) * 24 - 12).toFixed(1) + "deg");
    scene.appendChild(n);
    setTimeout(function () { n.remove(); }, 900);
  }
  function fort(force) {
    var t = Date.now();
    if (!perso || force < 0.6 || t - dernierMot < 7000) return;
    dernierMot = t;
    var r = scene.getBoundingClientRect(), f = perso.figure.getBoundingClientRect();
    if (r.bottom < 200) return;
    eclat(f.left - r.left + f.width * (son.sens > 0 ? 0.16 : 0.84), f.top - r.top + f.height * 0.42);
  }

  function initScene() {
    if (!scene) return;
    var fond = toile($(".scene-lignes", scene)), bas = toile($(".scene-ville", scene));
    fond.dessine = lignes; fond.cadence = 80; bas.dessine = ville; bas.cadence = 33;
    fond.foyer = function () {
      var r = fond.c.getBoundingClientRect(), f = $(".scene-perso", scene).getBoundingClientRect();
      return { x: f.left - r.left + f.width / 2, y: f.top - r.top + f.height * 0.22 };
    };
    fond.epargne = function (c, s) { return window.innerWidth > 860 && c < 0.1 && s > -0.93; };
    decors.push(fond, bas);

    if (SOURIS && !CALME) scene.addEventListener("pointermove", function (e) {
      regard.cx = e.clientX / window.innerWidth * 2 - 1;
      regard.cy = e.clientY / window.innerHeight * 2 - 1;
    });
    var bouton = $(".scene-toucher", scene);
    if (bouton) bouton.addEventListener("click", function (e) {
      var r = scene.getBoundingClientRect(), f = perso.figure.getBoundingClientRect();
      var clavier = !e.clientX && !e.clientY;
      son.coup = 1; son.sens = -son.sens; dernierMot = Date.now();
      eclat(clavier ? f.left - r.left + f.width / 2 : e.clientX - r.left, clavier ? f.top - r.top + f.height * 0.3 : e.clientY - r.top);
      perso.figure.classList.remove("brille"); void perso.figure.offsetWidth; perso.figure.classList.add("brille");
    });
    if (perso.bulle) perso.bulle.addEventListener("click", function () {
      document.dispatchEvent(new CustomEvent("dpt-radio:basculer"));
    });
  }

  function bulle() {
    if (!perso || !perso.bulle || !radio) return;
    var texte = "Appuie, je mets le son !";
    if (radio.playing) texte = radio.kind === "extract" && radio.track ? "Là, c’est «\u00a0" + radio.track.title + "\u00a0»" : "Chut, écoute ça…";
    else if (radio.audio.currentTime > 0) texte = "On remet le son ?";
    perso.bulle.hidden = false;
    perso.bulle.firstElementChild.textContent = texte;
    perso.bulle.setAttribute("aria-label", radio.playing ? texte + " Mettre la radio en pause" : texte + " Lancer la radio");
  }

  /* ---------------------------------------------------------------------- */
  /* Horizon en bas de page, titres en couleur                                */
  /* ---------------------------------------------------------------------- */

  var decors = [];

  function initHorizon() {
    var pied = $(".site-footer");
    if (!pied) return;
    var d = document.createElement("div");
    d.className = "horizon";
    d.setAttribute("aria-hidden", "true");
    d.appendChild(document.createElement("canvas"));
    pied.parentNode.insertBefore(d, pied);
    var o = toile(d.firstChild);
    o.dessine = ville; o.cadence = 33;
    decors.push(o);
  }

  function initTitres() {
    $$(".page-hero").forEach(function (p) {
      var c = document.createElement("canvas");
      c.className = "scene-lignes";
      c.setAttribute("aria-hidden", "true");
      p.insertBefore(c, p.firstChild);
      var o = toile(c), couv = $(".track-page-cover", p);
      o.dessine = lignes; o.cadence = 80;
      o.epargne = function (c, s) {
        if (!couv) return c < 0.1 && s > -0.93;
        return window.innerWidth >= 760 ? c > 0.2 : s > -0.1; // texte à droite, ou dessous sur téléphone
      };
      o.foyer = function () {
        if (!couv) return { x: o.l * 0.88, y: o.h * 0.5 };
        var r = c.getBoundingClientRect(), f = couv.getBoundingClientRect();
        return { x: f.left - r.left + f.width / 2, y: f.top - r.top + f.height / 2 };
      };
      // Page d'un titre : couleur de sa pochette.
      if (couv) {
        couleurDe($("img", couv).src).then(function (k) { if (k) p.style.setProperty("--panneau", k); });
      }
      decors.push(o);
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Pochettes                                                                */
  /* ---------------------------------------------------------------------- */

  function initPochettes(titres) {
    var clips = {};
    titres.forEach(function (t) { if (t.clip) clips[t.id] = t.clip; });

    // La pochette cliquée devient celle de la page du titre pendant le passage.
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href*='titres/']"), carte = a && a.closest(".track-card, .mur a");
      var img = carte && $("img", carte);
      if (img) img.style.viewTransitionName = "pochette";
    });
    if (!SOURIS || CALME) return;

    var carte = null, minuteur = null;
    function quitter() {
      clearTimeout(minuteur);
      if (!carte) return;
      carte.style.removeProperty("--rx"); carte.style.removeProperty("--ry");
      carte.classList.remove("est-survolee");
      var v = $(".apercu-clip", carte);
      if (v) { v.pause(); v.removeAttribute("src"); v.load(); v.remove(); }
      carte = null;
    }
    document.addEventListener("pointermove", function (e) {
      var c = e.target.closest && e.target.closest(".track-card");
      if (c !== carte) {
        quitter();
        if (!c) return;
        carte = c;
        c.classList.add("est-survolee");
        var clip = clips[c.getAttribute("data-id")];
        if (clip && !ECO) minuteur = setTimeout(function () {
          var v = document.createElement("video");
          v.className = "apercu-clip";
          v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
          v.addEventListener("playing", function () { v.classList.add("est-pret"); });
          v.src = clip + "#t=5"; // l'intro est la même sur la plupart des clips
          $(".track-cover", c).appendChild(v);
          var p = v.play(); if (p && p.catch) p.catch(function () { v.remove(); });
        }, 260);
      }
      if (!c) return;
      var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      c.style.setProperty("--ry", ((px - 0.5) * 9).toFixed(2) + "deg");
      c.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg");
      c.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      c.style.setProperty("--my", (py * 100).toFixed(1) + "%");
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", quitter);
  }

  /* Accueil : toutes les pochettes défilent sur deux rangées. */
  function initMur(titres) {
    var mur = $("[data-mur]");
    titres = titres.filter(function (t) { return t.cover && /^[a-z0-9][a-z0-9-]*$/.test(String(t.id || "")); });
    if (!mur || titres.length < 6) return;
    var milieu = Math.ceil(titres.length / 2);
    [titres.slice(0, milieu), titres.slice(milieu)].forEach(function (rang, i) {
      var piste = document.createElement("div");
      piste.className = "mur-piste" + (i ? " a-rebours" : "");
      [0, 1].forEach(function (copie) {
        var g = document.createElement("div");
        g.className = "mur-groupe";
        if (copie) { g.setAttribute("aria-hidden", "true"); g.inert = true; }
        rang.forEach(function (t) {
          var a = document.createElement("a"), img = document.createElement("img");
          a.href = "titres/" + t.id + ".html";
          img.src = t.cover; img.alt = t.title; img.width = img.height = 600; img.loading = "lazy"; img.decoding = "async";
          a.appendChild(img); g.appendChild(a);
        });
        piste.appendChild(g);
      });
      mur.appendChild(piste);
    });
    mur.closest("section").hidden = false;
  }

  /* ---------------------------------------------------------------------- */
  /* Démarrage                                                                */
  /* ---------------------------------------------------------------------- */

  function surRadio(d) {
    if (!radio || radio.src !== d.src) { coupVu = -1; tempsVu = 0; }
    radio = d;
    if (d.playing) preparer(d.src);
    document.documentElement.classList.toggle("radio-joue", d.playing);
    bulle();
    var src = d.playing && d.track ? d.track.cover : null;
    couleurDe(src).then(function (k) {
      if (radio !== d) return;
      if (k) document.documentElement.style.setProperty("--panneau", k);
      else if (!d.playing) document.documentElement.style.removeProperty("--panneau");
    });
  }
  document.addEventListener("dpt-radio", function (e) { surRadio(e.detail); });

  var avant = 0;
  function boucle(t) {
    var dt = Math.min(100, t - avant || 16);
    avant = t;
    if (decors.some(function (o) { return o.visible; })) {
      ecouter(t, dt);
      if (decors[0].visible) bouger(t, dt);
      decors.forEach(function (o) {
        if (!o.visible || !o.l || t < o.prochain) return;
        o.prochain = t + o.cadence;
        o.dessine(o, t);
      });
    }
    requestAnimationFrame(boucle);
  }

  initScene();
  initTitres();
  initHorizon();
  if (radio) surRadio(radio);
  if (!CALME) requestAnimationFrame(boucle);

  fetch("assets/data/tracks.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (titres) { if (Array.isArray(titres)) { initPochettes(titres); initMur(titres); } })
    .catch(function () { /* les pochettes restent simples */ });
})();
