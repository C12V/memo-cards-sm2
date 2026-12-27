(function (root) {
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
  const CSV_HEADERS = ["baralho", "frente", "verso", "dica", "tags", "repeticoes", "intervalo", "ef"];

  // Neutralize spreadsheet formula prefixes (=, +, -, @) on CSV export.
  function sanitizeCsvCell(value) {
    const str = String(value == null ? "" : value);
    const trimmed = str.replace(/\r?\n/g, " ");
    const safe = /^[=+\-@]/.test(trimmed) ? `'${trimmed}` : trimmed;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  function exportCSV(state) {
    const lines = [CSV_HEADERS.join(",")];
    for (const deck of state.decks) {
      for (const card of deck.cards) {
        lines.push([
          sanitizeCsvCell(deck.name),
          sanitizeCsvCell(card.front),
          sanitizeCsvCell(card.back),
          sanitizeCsvCell(card.hint),
          sanitizeCsvCell((card.tags || []).join(";")),
          sanitizeCsvCell(card.repetitions),
          sanitizeCsvCell(card.interval),
          sanitizeCsvCell(card.easeFactor)
        ].join(","));
      }
    }
    return lines.join("\n");
  }

  function parseCsvRow(line) {
    const cells = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        cells.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current);
    return cells;
  }

  function importCSV(text) {
    if (text.length > MAX_IMPORT_BYTES) {
      throw new Error("Arquivo excede o limite de 2 MB.");
    }
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error("CSV vazio ou sem registros.");
    }

    const deckMap = new Map();
    for (let i = 1; i < lines.length; i += 1) {
      const cols = parseCsvRow(lines[i]);
      if (cols.length < 3) continue;
      const deckName = cols[0].trim().replace(/^'/, "") || "Importado";
      const front = cols[1].trim().replace(/^'/, "");
      const back = cols[2].trim().replace(/^'/, "");
      if (!front || !back) continue;

      const hint = (cols[3] || "").trim().replace(/^'/, "");
      const tags = (cols[4] || "")
        .split(";")
        .map((t) => t.trim())
        .filter(Boolean);
      const repetitions = Math.max(0, parseInt(cols[5], 10) || 0);
      const interval = Math.max(0, parseInt(cols[6], 10) || 0);
      const easeFactor = Math.max(1.3, parseFloat(cols[7]) || 2.5);

      if (!deckMap.has(deckName)) {
        deckMap.set(deckName, {
          id: root.MemoStorage.uid("deck"),
          name: deckName.slice(0, 80),
          description: "Importado via CSV",
          cards: []
        });
      }
      deckMap.get(deckName).cards.push({
        id: root.MemoStorage.uid("c"),
        front: front.slice(0, 500),
        back: back.slice(0, 500),
        hint: hint.slice(0, 200),
        tags,
        repetitions,
        interval,
        easeFactor,
        dueAt: 0,
        lastReviewedAt: 0
      });
    }

    const imported = Array.from(deckMap.values());
    if (imported.length === 0) {
      throw new Error("Nenhum cartão válido encontrado no CSV.");
    }
    return imported;
  }

  function importJSON(text) {
    if (text.length > MAX_IMPORT_BYTES) {
      throw new Error("Arquivo excede o limite de 2 MB.");
    }
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.decks)) {
      throw new Error("Formato JSON inválido: esperado objeto com lista 'decks'.");
    }
    return root.MemoStorage.normalizeState(parsed);
  }

  root.MemoIO = {
    MAX_IMPORT_BYTES,
    sanitizeCsvCell,
    exportCSV,
    importCSV,
    importJSON
  };
})(window);
