(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";
  let state = window.MemoStorage.loadState();
  let activeDeckId = null;
  let reviewQueue = [];
  let reviewIndex = 0;
  let isFlipped = false;

  const el = {
    viewDashboard: document.getElementById("view-dashboard"),
    viewDeck: document.getElementById("view-deck"),
    viewReview: document.getElementById("view-review"),
    statDue: document.getElementById("stat-due"),
    statTotal: document.getElementById("stat-total"),
    statToday: document.getElementById("stat-today"),
    statEf: document.getElementById("stat-ef"),
    deckList: document.getElementById("deck-list"),
    chartWrap: document.getElementById("review-chart"),
    chartTotal: document.getElementById("chart-total"),
    deckTitle: document.getElementById("deck-title"),
    deckDesc: document.getElementById("deck-desc"),
    cardsTbody: document.getElementById("cards-tbody"),
    reviewProgress: document.getElementById("review-progress"),
    flashcard: document.getElementById("flashcard"),
    cardMeta: document.getElementById("card-meta"),
    cardFront: document.getElementById("card-front"),
    cardHint: document.getElementById("card-hint"),
    cardDivider: document.getElementById("card-divider"),
    cardBack: document.getElementById("card-back"),
    btnShowHint: document.getElementById("btn-show-hint"),
    btnFlip: document.getElementById("btn-flip"),
    gradeBar: document.getElementById("grade-bar"),
    dialogDeck: document.getElementById("dialog-deck"),
    formDeck: document.getElementById("form-deck"),
    dialogCard: document.getElementById("dialog-card"),
    formCard: document.getElementById("form-card"),
    fileImport: document.getElementById("file-import"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2600);
  }

  function showView(name) {
    el.viewDashboard.hidden = name !== "dashboard";
    el.viewDeck.hidden = name !== "deck";
    el.viewReview.hidden = name !== "review";
  }

  function getActiveDeck() {
    return state.decks.find((d) => d.id === activeDeckId) || null;
  }

  function persist() {
    window.MemoStorage.saveState(state);
  }

  function makeSvgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, String(v)));
    return node;
  }

  function renderChart() {
    const days = [];
    const now = new Date();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = window.SM2.todayKey(d);
      const count = Number(state.history[key]) || 0;
      days.push({
        label: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`,
        count
      });
    }

    const total = days.reduce((acc, item) => acc + item.count, 0);
    el.chartTotal.textContent = `${total} ${total === 1 ? "revisão" : "revisões"} no período`;

    const maxVal = Math.max(4, ...days.map((d) => d.count));
    const width = 760;
    const height = 180;
    const padLeft = 28;
    const padBottom = 30;
    const padTop = 18;
    const plotW = width - padLeft - 14;
    const plotH = height - padTop - padBottom;
    const slotW = plotW / days.length;
    const barW = Math.max(14, slotW - 10);

    const svg = makeSvgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      class: "chart-svg",
      role: "img",
      "aria-label": "Gráfico de revisões dos últimos 14 dias"
    });

    svg.appendChild(makeSvgEl("line", {
      x1: padLeft,
      y1: height - padBottom,
      x2: width - 10,
      y2: height - padBottom,
      stroke: "#cbd5e1",
      "stroke-width": 1
    }));

    days.forEach((item, idx) => {
      const barH = (item.count / maxVal) * plotH;
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = height - padBottom - barH;

      svg.appendChild(makeSvgEl("rect", {
        x: x.toFixed(1),
        y: y.toFixed(1),
        width: barW.toFixed(1),
        height: Math.max(barH, item.count > 0 ? 4 : 0).toFixed(1),
        rx: 1,
        fill: item.count > 0 ? "#7F1D1D" : "#E6E0D3"
      }));

      if (item.count > 0) {
        const valText = makeSvgEl("text", {
          x: (x + barW / 2).toFixed(1),
          y: Math.max(12, y - 5).toFixed(1),
          "text-anchor": "middle",
          "font-size": 11,
          fill: "#1F1D19"
        });
        valText.textContent = String(item.count);
        svg.appendChild(valText);
      }

      if (idx % 2 === 0 || idx === days.length - 1) {
        const lbl = makeSvgEl("text", {
          x: (x + barW / 2).toFixed(1),
          y: height - 10,
          "text-anchor": "middle",
          "font-size": 10,
          fill: "#625B50"
        });
        lbl.textContent = item.label;
        svg.appendChild(lbl);
      }
    });

    el.chartWrap.replaceChildren(svg);
  }

  function renderDashboard() {
    const now = Date.now();
    let totalCards = 0;
    let totalDue = 0;
    let efSum = 0;

    const nodes = state.decks.map((deck) => {
      const dueCount = deck.cards.filter((c) => window.SM2.isDue(c, now)).length;
      totalCards += deck.cards.length;
      totalDue += dueCount;
      deck.cards.forEach((c) => {
        efSum += c.easeFactor || 2.5;
      });

      const card = document.createElement("article");
      card.className = "deck-card";

      const title = document.createElement("h3");
      title.textContent = deck.name;

      const desc = document.createElement("p");
      desc.className = "subtitle";
      desc.textContent = deck.description || "Sem descrição";

      const stats = document.createElement("div");
      stats.className = "deck-stats";

      const dueSpan = document.createElement("span");
      dueSpan.className = "deck-due";
      dueSpan.textContent = `${dueCount} para revisar`;

      const countSpan = document.createElement("span");
      countSpan.textContent = `${deck.cards.length} cartões`;

      stats.append(dueSpan, countSpan);

      const actions = document.createElement("div");
      actions.className = "deck-actions";

      const btnStudy = document.createElement("button");
      btnStudy.type = "button";
      btnStudy.className = "btn btn-primary";
      btnStudy.textContent = "Estudar";
      btnStudy.addEventListener("click", () => {
        activeDeckId = deck.id;
        startReview();
      });

      const btnOpen = document.createElement("button");
      btnOpen.type = "button";
      btnOpen.className = "btn";
      btnOpen.textContent = "Gerenciar";
      btnOpen.addEventListener("click", () => {
        activeDeckId = deck.id;
        renderDeckView();
        showView("deck");
      });

      actions.append(btnStudy, btnOpen);
      card.append(title, desc, stats, actions);
      return card;
    });

    el.deckList.replaceChildren(...nodes);
    el.statDue.textContent = String(totalDue);
    el.statTotal.textContent = String(totalCards);
    el.statToday.textContent = String(state.history[window.SM2.todayKey()] || 0);
    el.statEf.textContent = totalCards > 0 ? (efSum / totalCards).toFixed(2) : "2.50";
    renderChart();
  }

  function renderDeckView() {
    const deck = getActiveDeck();
    if (!deck) {
      showView("dashboard");
      return;
    }
    el.deckTitle.textContent = deck.name;
    el.deckDesc.textContent = deck.description || "";

    const rows = deck.cards.map((card) => {
      const tr = document.createElement("tr");

      const tdFront = document.createElement("td");
      tdFront.textContent = card.front;

      const tdBack = document.createElement("td");
      tdBack.textContent = card.back;

      const tdTags = document.createElement("td");
      (card.tags || []).forEach((tag) => {
        const pill = document.createElement("span");
        pill.className = "tag-pill";
        pill.textContent = tag;
        tdTags.appendChild(pill);
      });

      const tdInt = document.createElement("td");
      tdInt.textContent = window.SM2.formatInterval(card.interval);

      const tdEf = document.createElement("td");
      tdEf.textContent = (card.easeFactor || 2.5).toFixed(2);

      const tdActions = document.createElement("td");
      const btnEdit = document.createElement("button");
      btnEdit.type = "button";
      btnEdit.className = "btn";
      btnEdit.textContent = "Editar";
      btnEdit.addEventListener("click", () => openCardModal(card));

      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "btn btn-danger";
      btnDel.textContent = "Excluir";
      btnDel.addEventListener("click", () => {
        deck.cards = deck.cards.filter((c) => c.id !== card.id);
        persist();
        renderDeckView();
        renderDashboard();
      });

      tdActions.append(btnEdit, " ", btnDel);
      tr.append(tdFront, tdBack, tdTags, tdInt, tdEf, tdActions);
      return tr;
    });

    if (rows.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6;
      td.textContent = "Nenhum cartão neste baralho.";
      tr.appendChild(td);
      rows.push(tr);
    }

    el.cardsTbody.replaceChildren(...rows);
  }

  function startReview() {
    const deck = getActiveDeck();
    if (!deck) return;
    const now = Date.now();
    const due = deck.cards.filter((c) => window.SM2.isDue(c, now));
    reviewQueue = due.length > 0 ? due.slice() : deck.cards.slice();
    if (reviewQueue.length === 0) {
      showToast("Adicione cartões antes de iniciar a revisão.");
      return;
    }
    reviewIndex = 0;
    showView("review");
    renderReviewCard();
  }

  function renderReviewCard() {
    const card = reviewQueue[reviewIndex];
    if (!card) {
      showToast("Revisão concluída!");
      renderDashboard();
      showView("dashboard");
      return;
    }

    isFlipped = false;
    el.reviewProgress.textContent = `${reviewIndex + 1} / ${reviewQueue.length}`;
    el.cardMeta.textContent = `${(card.tags || []).join(" · ") || "Sem tags"} · EF ${(card.easeFactor || 2.5).toFixed(2)}`;
    el.cardFront.textContent = card.front;
    el.cardBack.textContent = card.back;
    el.cardHint.textContent = card.hint ? `Dica: ${card.hint}` : "";
    el.cardHint.hidden = true;
    el.cardDivider.hidden = true;
    el.cardBack.hidden = true;
    el.btnShowHint.hidden = !card.hint;
    el.btnFlip.hidden = false;
    el.gradeBar.hidden = true;

    [1, 2, 3, 4].forEach((grade) => {
      const preview = window.SM2.calculateSM2(card, grade);
      const target = document.getElementById(`next-${grade}`);
      if (target) target.textContent = window.SM2.formatInterval(preview.interval);
    });
  }

  function flipCard() {
    if (el.viewReview.hidden || isFlipped) return;
    isFlipped = true;
    el.cardDivider.hidden = false;
    el.cardBack.hidden = false;
    el.btnFlip.hidden = true;
    el.gradeBar.hidden = false;
  }

  function applyGrade(grade) {
    if (!isFlipped) return;
    const card = reviewQueue[reviewIndex];
    if (!card) return;
    const updated = window.SM2.calculateSM2(card, grade);
    Object.assign(card, updated);

    const key = window.SM2.todayKey();
    state.history[key] = (Number(state.history[key]) || 0) + 1;
    persist();

    reviewIndex += 1;
    renderReviewCard();
  }

  function openCardModal(card) {
    document.getElementById("modal-card-title").textContent = card ? "Editar cartão" : "Novo cartão";
    document.getElementById("input-card-id").value = card ? card.id : "";
    document.getElementById("input-card-front").value = card ? card.front : "";
    document.getElementById("input-card-back").value = card ? card.back : "";
    document.getElementById("input-card-hint").value = card ? card.hint || "" : "";
    document.getElementById("input-card-tags").value = card ? (card.tags || []).join(", ") : "";
    el.dialogCard.showModal();
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.getElementById("btn-new-deck").addEventListener("click", () => {
    el.formDeck.reset();
    el.dialogDeck.showModal();
  });
  document.getElementById("cancel-deck").addEventListener("click", () => el.dialogDeck.close());
  el.formDeck.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("input-deck-name").value.trim();
    const description = document.getElementById("input-deck-desc").value.trim();
    if (!name) return;
    state.decks.push({
      id: window.MemoStorage.uid("deck"),
      name,
      description,
      cards: []
    });
    persist();
    el.dialogDeck.close();
    renderDashboard();
    showToast("Baralho criado.");
  });

  document.getElementById("btn-back-dashboard").addEventListener("click", () => {
    renderDashboard();
    showView("dashboard");
  });
  document.getElementById("btn-start-review").addEventListener("click", startReview);
  document.getElementById("btn-new-card").addEventListener("click", () => openCardModal(null));
  document.getElementById("btn-delete-deck").addEventListener("click", () => {
    if (state.decks.length <= 1) {
      showToast("Mantenha ao menos um baralho.");
      return;
    }
    state.decks = state.decks.filter((d) => d.id !== activeDeckId);
    activeDeckId = null;
    persist();
    renderDashboard();
    showView("dashboard");
    showToast("Baralho excluído.");
  });

  document.getElementById("cancel-card").addEventListener("click", () => el.dialogCard.close());
  el.formCard.addEventListener("submit", (e) => {
    e.preventDefault();
    const deck = getActiveDeck();
    if (!deck) return;
    const id = document.getElementById("input-card-id").value;
    const front = document.getElementById("input-card-front").value.trim();
    const back = document.getElementById("input-card-back").value.trim();
    const hint = document.getElementById("input-card-hint").value.trim();
    const tags = document.getElementById("input-card-tags").value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (!front || !back) return;
    if (id) {
      const existing = deck.cards.find((c) => c.id === id);
      if (existing) Object.assign(existing, { front, back, hint, tags });
    } else {
      deck.cards.push(window.MemoStorage.makeCard(front, back, hint, tags));
    }
    persist();
    el.dialogCard.close();
    renderDeckView();
    renderDashboard();
  });

  document.getElementById("btn-exit-review").addEventListener("click", () => {
    renderDashboard();
    showView("dashboard");
  });
  el.btnShowHint.addEventListener("click", () => {
    el.cardHint.hidden = false;
  });
  el.btnFlip.addEventListener("click", flipCard);
  el.flashcard.addEventListener("click", flipCard);
  document.querySelectorAll(".grade-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyGrade(Number(btn.dataset.grade)));
  });

  document.addEventListener("keydown", (e) => {
    if (el.viewReview.hidden) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.code === "Space") {
      e.preventDefault();
      flipCard();
    } else if (isFlipped && ["1", "2", "3", "4"].includes(e.key)) {
      applyGrade(Number(e.key));
    }
  });

  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadFile(JSON.stringify(state, null, 2), "memocards-backup.json", "application/json");
  });
  document.getElementById("btn-export-csv").addEventListener("click", () => {
    downloadFile(window.MemoIO.exportCSV(state), "memocards.csv", "text/csv;charset=utf-8");
  });
  document.getElementById("btn-import").addEventListener("click", () => el.fileImport.click());
  el.fileImport.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > window.MemoIO.MAX_IMPORT_BYTES) {
      showToast("Arquivo maior que 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || "");
        if (file.name.toLowerCase().endsWith(".json")) {
          state = window.MemoIO.importJSON(text);
          showToast("Backup JSON restaurado.");
        } else {
          const imported = window.MemoIO.importCSV(text);
          state.decks.push(...imported);
          showToast(`${imported.length} baralho(s) importado(s) do CSV.`);
        }
        persist();
        renderDashboard();
        showView("dashboard");
      } catch (err) {
        showToast(err.message || "Falha ao importar arquivo.");
      } finally {
        el.fileImport.value = "";
      }
    };
    reader.readAsText(file, "UTF-8");
  });

  renderDashboard();
})();
