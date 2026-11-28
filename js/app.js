/* NOEFORMS — carnet de formules mathématiques
   Stockage : localStorage (clé "noeforms.v1") */
(function () {
  "use strict";

  var KEY = "noeforms.v1";
  var ALL = "Toutes";

  var SEED = [
    { id: "s1", title: "Théorème de Pythagore", cat: "Géométrie", fav: true,
      latex: "a^2 + b^2 = c^2",
      desc: "Dans un triangle rectangle, le carré de l’hypoténuse (c) est égal à la somme des carrés des deux autres côtés (a et b).\nExemple : a = 3, b = 4 donne c = 5." },
    { id: "s2", title: "Formule quadratique", cat: "Algèbre", fav: false,
      latex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}",
      desc: "Donne les solutions de ax² + bx + c = 0 (avec a ≠ 0). Le discriminant b² − 4ac indique le nombre de solutions réelles." },
    { id: "s3", title: "Identité d’Euler", cat: "Analyse", fav: true,
      latex: "e^{i\\pi} + 1 = 0",
      desc: "Relie cinq constantes fondamentales : e, i, π, 1 et 0. Elle découle de la formule e^{iθ} = cos θ + i sin θ." },
    { id: "s4", title: "Dérivée d’un produit", cat: "Analyse", fav: false,
      latex: "(u \\cdot v)' = u'v + uv'",
      desc: "Pour dériver le produit de deux fonctions dérivables u et v, on dérive l’une en gardant l’autre, puis on additionne." },
    { id: "s5", title: "Intégrale de Gauss", cat: "Analyse", fav: false,
      latex: "\\int_{-\\infty}^{+\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}",
      desc: "Intégrale de la courbe en cloche. Elle est à la base de la loi normale en probabilités." },
    { id: "s6", title: "Probabilités conditionnelles (Bayes)", cat: "Probabilités", fav: false,
      latex: "P(A \\mid B) = \\frac{P(B \\mid A)\\,P(A)}{P(B)}",
      desc: "Permet de mettre à jour la probabilité d’un événement A quand on sait que B s’est produit." },
    { id: "s7", title: "Somme des n premiers entiers", cat: "Algèbre", fav: false,
      latex: "\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}",
      desc: "Somme 1 + 2 + … + n. Astuce de Gauss : on additionne les termes par paires qui valent n + 1." }
  ];

  var HELPERS = [
    ["x²", "^{2}"], ["xₙ", "_{n}"], ["a/b", "\\frac{a}{b}"], ["√", "\\sqrt{x}"],
    ["∑", "\\sum_{k=1}^{n}"], ["∫", "\\int_{a}^{b}"], ["lim", "\\lim_{x \\to 0}"],
    ["π", "\\pi"], ["θ", "\\theta"], ["α", "\\alpha"], ["Δ", "\\Delta"], ["∞", "\\infty"],
    ["±", "\\pm"], ["≤", "\\leq"], ["≥", "\\geq"], ["≠", "\\neq"], ["×", "\\times"], ["·", "\\cdot"]
  ];

  var SYMBOLS = ["π", "∑", "∫", "√", "∞", "Δ", "θ", "≈", "∂", "λ", "φ", "ε", "÷", "±"];

  /* ---------- Outils ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function uid() { return "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function render(latex, el, display) {
    try {
      window.katex.render(latex, el, { throwOnError: true, displayMode: !!display, trust: false });
      return true;
    } catch (e) {
      el.textContent = latex;
      return false;
    }
  }

  /* ---------- Données ---------- */
  var formulas = load();
  var activeCat = ALL;
  var query = "";
  var editingId = null;
  var deletingId = null;

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (Array.isArray(data)) return data;
      }
    } catch (e) { /* stockage indisponible : on repart des exemples */ }
    return SEED.map(function (f) { return Object.assign({}, f); });
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(formulas)); }
    catch (e) { toast("Enregistrement impossible dans ce navigateur."); }
  }

  /* ---------- Toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  /* ---------- Affichage ---------- */
  function categories() {
    var set = {};
    formulas.forEach(function (f) { if (f.cat) set[f.cat] = true; });
    return Object.keys(set).sort(function (a, b) { return a.localeCompare(b, "fr"); });
  }

  function renderChips() {
    var cats = [ALL].concat(categories());
    if (cats.indexOf(activeCat) === -1) activeCat = ALL;
    var box = $("chips");
    box.innerHTML = "";
    cats.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", c === activeCat ? "true" : "false");
      b.textContent = c;
      b.addEventListener("click", function () { activeCat = c; renderAll(); });
      box.appendChild(b);
    });
    var dl = $("catList");
    dl.innerHTML = categories().map(function (c) { return '<option value="' + esc(c) + '">'; }).join("");
  }

  function matches(f) {
    if (activeCat !== ALL && f.cat !== activeCat) return false;
    if (!query) return true;
    var q = query.toLowerCase();
    return (f.title + " " + (f.desc || "") + " " + (f.cat || "")).toLowerCase().indexOf(q) !== -1;
  }

  function cardEl(f, animate) {
    var c = document.createElement("article");
    c.className = "card" + (animate ? " enter" : "");
    c.dataset.id = f.id;
    c.innerHTML =
      '<div class="card-top">' +
        '<span class="tag">' + esc(f.cat || "Sans catégorie") + "</span>" +
        '<button class="fav" type="button" aria-pressed="' + (f.fav ? "true" : "false") +
          '" aria-label="Marquer comme favorite" data-act="fav">' + (f.fav ? "★" : "☆") + "</button>" +
      "</div>" +
      "<h3>" + esc(f.title) + "</h3>" +
      '<div class="formula"></div>' +
      '<p class="desc">' + (f.desc ? esc(f.desc) : "<em>Pas de description.</em>") + "</p>" +
      '<div class="card-actions">' +
        '<button class="mini" type="button" data-act="copy">Copier le LaTeX</button>' +
        '<button class="mini" type="button" data-act="edit">Modifier</button>' +
        '<button class="mini del" type="button" data-act="del">Supprimer</button>' +
      "</div>";
    render(f.latex, c.querySelector(".formula"), true);
    return c;
  }

  var firstPaint = true;
  function renderGrid() {
    var grid = $("grid");
    grid.innerHTML = "";
    var list = formulas.filter(matches);
    list.forEach(function (f, i) {
      var el = cardEl(f, true);
      el.style.animationDelay = (firstPaint ? i * 70 : Math.min(i, 6) * 30) + "ms";
      grid.appendChild(el);
    });
    firstPaint = false;

    var empty = $("empty");
    empty.hidden = list.length > 0;
    if (!list.length) {
      $("emptyText").textContent = formulas.length
        ? "Aucune formule ne correspond à votre recherche."
        : "Votre carnet est vide. Ajoutez votre première formule.";
    }
  }

  function renderStats() {
    $("statTotal").textContent = formulas.length;
    $("statCats").textContent = categories().length;
    $("statFav").textContent = formulas.filter(function (f) { return f.fav; }).length;
  }

  function renderAll() { renderChips(); renderGrid(); renderStats(); }

  /* ---------- Actions sur les cartes ---------- */
  $("grid").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var card = btn.closest(".card");
    var f = formulas.find(function (x) { return x.id === card.dataset.id; });
    if (!f) return;
    var act = btn.dataset.act;

    if (act === "fav") {
      f.fav = !f.fav; save(); renderStats();
      btn.setAttribute("aria-pressed", f.fav ? "true" : "false");
      btn.textContent = f.fav ? "★" : "☆";
    } else if (act === "edit") {
      openForm(f);
    } else if (act === "del") {
      deletingId = f.id;
      $("delText").textContent = "« " + f.title + " » sera retirée de votre carnet. Cette action est définitive.";
      $("delDialog").showModal();
    } else if (act === "copy") {
      copyText(f.latex);
    }
  });

  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(
        function () { toast("LaTeX copié"); },
        function () { toast("Copie impossible"); }
      );
    } else { toast("Copie non prise en charge ici"); }
  }

  /* ---------- Formulaire ---------- */
  var dlg = $("formDialog");

  function openForm(f) {
    editingId = f ? f.id : null;
    $("dlgTitle").textContent = f ? "Modifier la formule" : "Nouvelle formule";
    $("btnSave").textContent = f ? "Enregistrer les modifications" : "Enregistrer la formule";
    $("fTitle").value = f ? f.title : "";
    $("fCat").value = f ? (f.cat || "") : "";
    $("fLatex").value = f ? f.latex : "";
    $("fDesc").value = f ? (f.desc || "") : "";
    $("errTitle").hidden = true;
    $("errLatex").hidden = true;
    updatePreview();
    dlg.showModal();
    $("fTitle").focus();
  }

  function updatePreview() {
    var box = $("preview");
    var v = $("fLatex").value.trim();
    box.innerHTML = "";
    if (!v) { box.innerHTML = '<span class="hint">L’aperçu de votre formule apparaît ici.</span>'; return; }
    var span = document.createElement("span");
    box.appendChild(span);
    if (!render(v, span, true)) {
      box.innerHTML = '<span class="bad">Formule invalide : vérifiez les accolades et les commandes.</span>';
    }
  }

  function buildHelpers() {
    var box = $("helpers");
    HELPERS.forEach(function (h) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = h[0];
      b.title = h[1];
      b.addEventListener("click", function () {
        var ta = $("fLatex");
        var s = ta.selectionStart, e2 = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + h[1] + ta.value.slice(e2);
        ta.focus();
        ta.selectionStart = ta.selectionEnd = s + h[1].length;
        updatePreview();
      });
      box.appendChild(b);
    });
  }

  $("fLatex").addEventListener("input", updatePreview);

  $("formulaForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("fTitle").value.trim();
    var latex = $("fLatex").value.trim();
    $("errTitle").hidden = !!title;
    $("errLatex").hidden = !!latex;
    if (!title) { $("fTitle").focus(); return; }
    if (!latex) { $("fLatex").focus(); return; }

    var data = {
      title: title,
      cat: $("fCat").value.trim(),
      latex: latex,
      desc: $("fDesc").value.trim()
    };

    if (editingId) {
      var f = formulas.find(function (x) { return x.id === editingId; });
      Object.assign(f, data);
      toast("Formule modifiée");
    } else {
      formulas.unshift(Object.assign({ id: uid(), fav: false }, data));
      toast("Formule ajoutée");
    }
    save();
    dlg.close();
    renderAll();
    startBoard();
  });

  dlg.querySelectorAll("[data-close]").forEach(function (b) {
    b.addEventListener("click", function () { dlg.close(); });
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });

  /* ---------- Suppression ---------- */
  var del = $("delDialog");
  del.querySelector("[data-close-del]").addEventListener("click", function () { del.close(); });
  $("btnConfirmDel").addEventListener("click", function () {
    var id = deletingId;
    del.close();
    var card = document.querySelector('.card[data-id="' + id + '"]');
    function finish() {
      formulas = formulas.filter(function (x) { return x.id !== id; });
      save(); renderAll(); startBoard();
      toast("Formule supprimée");
    }
    if (card) { card.classList.remove("enter"); card.classList.add("leave"); setTimeout(finish, 330); }
    else finish();
  });

  /* ---------- Recherche, boutons d'ajout ---------- */
  $("search").addEventListener("input", function (e) { query = e.target.value.trim(); renderGrid(); });
  ["btnNewTop", "btnNewHero", "btnNewEmpty"].forEach(function (id) {
    $(id).addEventListener("click", function () { openForm(null); });
  });

  /* ---------- Export / Import ---------- */
  $("btnExport").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(formulas, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "noeforms-carnet.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
    toast("Carnet exporté");
  });

  $("importFile").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var data = JSON.parse(r.result);
        if (!Array.isArray(data)) throw new Error("format");
        var added = 0;
        data.forEach(function (f) {
          if (f && typeof f.title === "string" && typeof f.latex === "string") {
            formulas.push({
              id: uid(), title: f.title.slice(0, 80), latex: f.latex,
              cat: typeof f.cat === "string" ? f.cat.slice(0, 30) : "",
              desc: typeof f.desc === "string" ? f.desc.slice(0, 600) : "",
              fav: !!f.fav
            });
            added++;
          }
        });
        save(); renderAll(); startBoard();
        toast(added + " formule(s) importée(s)");
      } catch (err) {
        toast("Fichier invalide : choisissez un export NOEFORMS (.json)");
      }
      e.target.value = "";
    };
    r.readAsText(file);
  });

  /* ---------- Hero : tableau qui écrit les formules ---------- */
  var boardTimer, boardIdx = 0;
  function startBoard() {
    clearInterval(boardTimer);
    var pool = formulas.length ? formulas : SEED;
    function show() {
      var f = pool[boardIdx % pool.length];
      boardIdx++;
      var zone = $("boardFormula");
      zone.innerHTML = "";
      var w = document.createElement("span");
      w.className = "wipe";
      zone.appendChild(w);
      render(f.latex, w, false);
      var n = $("boardName");
      n.style.opacity = 0;
      setTimeout(function () { n.textContent = f.title; n.style.opacity = 1; }, 250);
    }
    show();
    boardTimer = setInterval(show, 4800);
  }

  /* ---------- Hero : symboles flottants ---------- */
  function buildSymbols() {
    var box = document.querySelector(".symbols");
    SYMBOLS.forEach(function (s, i) {
      var el = document.createElement("span");
      el.textContent = s;
      el.style.left = (4 + (i * 71) % 92) + "%";
      el.style.top = (6 + (i * 37) % 70) + "%";
      el.style.fontSize = (2.4 + (i % 4) * 1.4) + "rem";
      el.style.setProperty("--d", (9 + (i % 5) * 2.2) + "s");
      el.style.setProperty("--r0", (-12 + (i % 3) * 8) + "deg");
      el.style.setProperty("--r1", (6 + (i % 4) * 5) + "deg");
      box.appendChild(el);
    });
  }

  /* ---------- Démarrage ---------- */
  if (!window.katex) {
    toast("Moteur de formules introuvable (dossier vendor/katex).");
  }
  buildHelpers();
  buildSymbols();
  renderAll();
  startBoard();
})();
