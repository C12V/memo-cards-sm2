(function (root) {
  const MIN_EF = 1.3;
  const MS_PER_DAY = 86400000;

  function todayKey(date) {
    const d = date instanceof Date ? date : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function qualityFromGrade(grade) {
    if (grade === 1) return 1;
    if (grade === 2) return 3;
    if (grade === 3) return 4;
    return 5;
  }

  // SM-2: EF >= 1.3; repetitions reset on lapse (quality < 3).
  function calculateSM2(card, grade, nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    const quality = qualityFromGrade(grade);
    let repetitions = Number.isFinite(card.repetitions) ? card.repetitions : 0;
    let interval = Number.isFinite(card.interval) ? card.interval : 0;
    let easeFactor = Number.isFinite(card.easeFactor) ? card.easeFactor : 2.5;

    if (quality < 3) {
      repetitions = 0;
      interval = 1;
    } else {
      if (repetitions === 0) {
        interval = grade === 4 ? 4 : 1;
      } else if (repetitions === 1) {
        interval = grade === 4 ? 8 : 6;
      } else {
        const bonus = grade === 2 ? 0.85 : grade === 4 ? 1.3 : 1;
        interval = Math.max(1, Math.round(interval * easeFactor * bonus));
      }
      repetitions += 1;
    }

    const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
    easeFactor = Math.max(MIN_EF, Math.round((easeFactor + delta) * 100) / 100);

    return {
      repetitions,
      interval,
      easeFactor,
      dueAt: now + interval * MS_PER_DAY,
      lastReviewedAt: now
    };
  }

  function formatInterval(days) {
    if (!days || days <= 0) return "Novo";
    if (days === 1) return "1 dia";
    if (days < 30) return `${days} dias`;
    const months = Math.round((days / 30) * 10) / 10;
    return `${months} ${months === 1 ? "mês" : "meses"}`;
  }

  function isDue(card, nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    return !card.dueAt || card.dueAt <= now;
  }

  root.SM2 = {
    MIN_EF,
    todayKey,
    calculateSM2,
    formatInterval,
    isDue
  };
})(window);
