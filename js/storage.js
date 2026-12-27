(function (root) {
  const STORAGE_KEY = "memo_cards_sm2_v1";

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function makeCard(front, back, hint, tags) {
    return {
      id: uid("c"),
      front,
      back,
      hint: hint || "",
      tags: Array.isArray(tags) ? tags : [],
      repetitions: 0,
      interval: 0,
      easeFactor: 2.5,
      dueAt: 0,
      lastReviewedAt: 0
    };
  }

  function seedState() {
    const d1 = {
      id: "deck_ingles",
      name: "Inglês Essencial",
      description: "Expressões frequentes para leitura e conversa.",
      cards: [
        makeCard("How do you say 'de nada' in English?", "You're welcome.", "Resposta a thank you", ["cortesia"]),
        makeCard("What does 'figure out' mean?", "Descobrir ou resolver algo.", "Verbo frasal", ["phrasal-verb"]),
        makeCard("Translate: 'I look forward to hearing from you.'", "Aguardo seu retorno.", "Uso comum em e-mails", ["trabalho"]),
        makeCard("What does 'deadline' mean?", "Prazo final.", "Agenda", ["trabalho"]),
        makeCard("Difference between 'borrow' and 'lend'?", "Borrow é pegar emprestado; lend é emprestar.", "Direção da ação", ["vocabulario"])
      ]
    };

    const d2 = {
      id: "deck_financas",
      name: "Finanças Pessoais",
      description: "Conceitos básicos de juros, reserva e orçamento.",
      cards: [
        makeCard("O que é reserva de emergência?", "Valor de 6 a 12 meses de despesas em investimento líquido e seguro.", "Proteção", ["planejamento"]),
        makeCard("Fórmula dos juros compostos?", "M = C * (1 + i)^t", "Juros sobre juros", ["matematica"]),
        makeCard("O que é inflação?", "Aumento generalizado dos preços e perda do poder de compra.", "IPCA", ["economia"]),
        makeCard("O que é liquidez diária?", "Possibilidade de resgatar o dinheiro no mesmo dia útil.", "Resgate", ["investimentos"]),
        makeCard("Regra 50-30-20?", "50% essenciais, 30% estilo de vida e 20% metas/investimentos.", "Orçamento", ["planejamento"])
      ]
    };

    return {
      version: 1,
      decks: [d1, d2],
      history: {}
    };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.decks)) {
      return seedState();
    }
    const decks = raw.decks
      .filter((d) => d && typeof d.name === "string" && Array.isArray(d.cards))
      .map((d) => ({
        id: typeof d.id === "string" ? d.id : uid("deck"),
        name: d.name.slice(0, 80),
        description: typeof d.description === "string" ? d.description.slice(0, 160) : "",
        cards: d.cards
          .filter((c) => c && typeof c.front === "string" && typeof c.back === "string")
          .map((c) => ({
            id: typeof c.id === "string" ? c.id : uid("c"),
            front: c.front.slice(0, 500),
            back: c.back.slice(0, 500),
            hint: typeof c.hint === "string" ? c.hint.slice(0, 200) : "",
            tags: Array.isArray(c.tags) ? c.tags.filter((t) => typeof t === "string").slice(0, 10) : [],
            repetitions: Number.isFinite(c.repetitions) ? c.repetitions : 0,
            interval: Number.isFinite(c.interval) ? c.interval : 0,
            easeFactor: Number.isFinite(c.easeFactor) ? Math.max(1.3, c.easeFactor) : 2.5,
            dueAt: Number.isFinite(c.dueAt) ? c.dueAt : 0,
            lastReviewedAt: Number.isFinite(c.lastReviewedAt) ? c.lastReviewedAt : 0
          }))
      }));

    if (decks.length === 0) return seedState();
    const history = raw.history && typeof raw.history === "object" ? raw.history : {};
    return { version: 1, decks, history };
  }

  function loadState() {
    try {
      const text = localStorage.getItem(STORAGE_KEY);
      if (!text) return seedState();
      return normalizeState(JSON.parse(text));
    } catch (_err) {
      return seedState();
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  root.MemoStorage = {
    uid,
    makeCard,
    loadState,
    saveState,
    normalizeState
  };
})(window);
