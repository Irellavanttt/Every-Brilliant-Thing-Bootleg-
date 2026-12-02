import { playhtml } from "https://unpkg.com/playhtml";

var MAX_NOTES = 150;          // oldest notes are removed past this, so the wall can’t grow forever
var COOLDOWN_MS = 5000;       // one post per visitor every 5 seconds
var COLORS = ["var(--n0)", "var(--n1)", "var(--n2)", "var(--n3)"];
var chosen = 0, els = {}, connected = false;

var wall = document.getElementById("wall");
var statusEl = document.getElementById("status");
var postBtn = document.getElementById("post");

// intro
var intro = document.getElementById("intro");
function closeIntro() { intro.classList.add("gone"); }
intro.addEventListener("click", closeIntro);
intro.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") closeIntro(); });

// colour picker
var cWrap = document.getElementById("colors");
COLORS.forEach(function (c, i) {
    var b = document.createElement("button");
    b.style.background = c; b.setAttribute("aria-label", "Colour " + (i + 1));
    b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
    b.onclick = function () {
        chosen = i;
        [].forEach.call(cWrap.children, function (x, j) { x.setAttribute("aria-pressed", j === i ? "true" : "false"); });
    };
    cWrap.appendChild(b);
});

playhtml.init();

// Called whenever the shared note list changes (for anyone). Read-only: it never writes data.
function syncNotes(data) {
    var list = (data && data.notes) || [];
    var live = {};
    list.forEach(function (n) {
        live[n.id] = 1;
        if (els[n.id]) return;
        var el = document.createElement("div");
        el.className = "note";
        el.id = "note-" + n.id;
        el.setAttribute("can-move", "");
        el.textContent = n.text;
        el.style.background = COLORS[n.c] || COLORS[0];
        el.style.transform = "";
        var W = window.innerWidth, H = window.innerHeight;
        el.style.left = Math.max(0, Math.min(W - 180, n.xf * W)) + "px";
        el.style.top = Math.max(0, Math.min(H - 150, n.yf * H)) + "px";
        wall.appendChild(el);
        els[n.id] = el;
        playhtml.setupPlayElement(el);   // makes this new note draggable and synced
    });
    Object.keys(els).forEach(function (id) {
        if (!live[id]) { els[id].remove(); delete els[id]; }
    });
    if (!connected) {
        connected = true;
        statusEl.textContent = "";
        postBtn.disabled = false;
    }
}

var handle = playhtml.register(wall, {
    defaultData: { notes: [] },
    update: function (ctx) { syncNotes(ctx.data); }
});

// Posting
postBtn.onclick = function () {
    var ta = document.getElementById("text"), v = ta.value.trim();
    if (!v) return;
    try {
        var last = +localStorage.getItem("lastPost") || 0;
        if (Date.now() - last < COOLDOWN_MS) { statusEl.textContent = "Easy there, give it a few seconds before posting again."; return; }
        localStorage.setItem("lastPost", String(Date.now()));
    } catch (e) { }
    var note = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text: v.slice(0, 140), c: chosen,
        xf: 0.3 + Math.random() * 0.4, yf: 0.35 + Math.random() * 0.3
    };
    handle.setData(function (d) {
        d.notes.push(note);
        while (d.notes.length > MAX_NOTES) {
            var old = d.notes.splice(0, 1)[0];
            try { playhtml.deleteElementData("can-move", "note-" + old.id); } catch (e) { }
        }
    });
    ta.value = ""; statusEl.textContent = "";
};
