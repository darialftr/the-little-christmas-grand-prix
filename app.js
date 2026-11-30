(() => {
  const YEAR = 2026;
  const DATA = Array.isArray(window.SURPRISES) ? window.SURPRISES : [];
  const grid = document.getElementById("calendar-grid");
  const modal = document.getElementById("surprise-modal");
  const closeBtn = document.getElementById("modal-close");
  const openedKey = "littleChristmasGP_opened_" + YEAR;
  const opened = new Set(JSON.parse(localStorage.getItem(openedKey) || "[]"));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDay = new Date(YEAR, 11, 1);
  const lastDay = new Date(YEAR, 11, 24);

  function available(day) {
    // Exactly one new door is available on its calendar date.
    return today.getFullYear() === YEAR && today.getMonth() === 11 && today.getDate() === day;
  }
  function isCurrent(day) {
    return today.getFullYear() === YEAR && today.getMonth() === 11 && today.getDate() === day;
  }
  function escapeHtml(value="") {
    return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function getData(day) { return DATA.find(x => Number(x.day) === day) || {day,title:"A little surprise",emoji:"🎁",type:"physical"}; }

  function render() {
    grid.innerHTML = "";
    for (let day=1; day<=24; day++) {
      const item = getData(day);
      const canOpen = available(day);
      const hasOpened = opened.has(day);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "day-card " + (!canOpen ? "locked " : "") + (hasOpened ? "opened " : "") + (isCurrent(day) ? "today" : "");
      card.disabled = !canOpen;
      const targetDate = new Date(YEAR, 11, day);
      const missed = today > targetDate && !hasOpened;
      const status = hasOpened ? "COMPLETED" : canOpen ? "READY TO OPEN" : missed ? "MISSED" : "LOCKED";
      card.innerHTML = `<span class="day-top"><span class="day-number">${String(day).padStart(2,"0")}</span><span class="day-status">${hasOpened ? "✓" : canOpen ? "✦" : "🔒"}</span></span><span class="day-emoji">${escapeHtml(item.emoji || "🎁")}</span><span><span class="day-name">${escapeHtml(item.title || "A little surprise")}</span><span class="day-state">${status}</span></span>`;
      if (canOpen) card.addEventListener("click", () => openSurprise(day));
      grid.appendChild(card);
    }
    const count = opened.size;
    document.getElementById("progress-label").textContent = `${count} / 24 STOPS COMPLETED`;
    document.getElementById("progress-fill").style.width = `${count/24*100}%`;
  }

  function contentFor(item) {
    const text = item.text || item.description || "Your surprise is waiting to be added here. ❤️";
    let html = "";
    if (item.type === "memory" || item.type === "letter" || item.type === "final" || item.type === "reasons" || item.type === "award" || item.type === "envelope") {
      html += `<div class="memory-quote">${escapeHtml(text).replace(/\n/g,"<br>")}</div>`;
    } else {
      html += `<p>${escapeHtml(text).replace(/\n/g,"<br>")}</p>`;
    }
    if (item.image) html += `<img src="${escapeHtml(item.image)}" alt="A memory" onerror="this.style.display='none'">`;
    if (item.type === "audio" && item.audio) html += `<audio controls preload="none" src="${escapeHtml(item.audio)}"></audio>`;
    if (item.type === "playlist" || item.type === "movie" || item.type === "song") {
      if (item.link) html += `<a href="${escapeHtml(item.link)}" target="_blank" rel="noopener">${escapeHtml(item.buttonText || "Open your surprise")} ↗</a>`;
    }
    if (item.type === "voucher" && item.redeemOn) html += `<p><b>Redeem on:</b> ${escapeHtml(item.redeemOn)}</p>`;
    if (item.type === "clues" && Array.isArray(item.clues)) {
      html += item.clues.map((clue,i)=>`<p><b>Clue ${i+1}:</b> ${escapeHtml(clue)}</p>`).join("");
    }
    if (item.type === "quiz" && Array.isArray(item.questions)) {
      html += item.questions.map((q,i)=>`<p><b>${i+1}. ${escapeHtml(q.question || "")}</b><br>${escapeHtml(q.answer || "")}</p>`).join("");
    }
    if (Array.isArray(item.items) && item.items.length) {
      html += `<ul>${item.items.map(x=>`<li>${escapeHtml(x)}</li>`).join("")}</ul>`;
    }
    return html;
  }

  function openSurprise(day) {
    if (!available(day)) return;
    const item = getData(day);
    opened.add(day);
    localStorage.setItem(openedKey, JSON.stringify([...opened]));
    document.getElementById("modal-day").textContent = `STOP ${String(day).padStart(2,"0")} · DECEMBER ${day}`;
    document.getElementById("modal-emoji").textContent = item.emoji || "🎁";
    document.getElementById("modal-kicker").textContent = item.type === "voucher" ? "A LITTLE EXPERIENCE" : "A LITTLE SURPRISE";
    document.getElementById("modal-title").textContent = item.title || "Your surprise";
    document.getElementById("modal-content").innerHTML = contentFor(item);
    document.getElementById("modal-footer").textContent = day === 24 ? "YOU MADE IT TO THE FINISH LINE ♥" : "COME BACK TOMORROW FOR THE NEXT STOP ♥";
    modal.classList.add("visible");
    modal.setAttribute("aria-hidden","false");
    document.body.style.overflow = "hidden";
    render();
  }

  function closeModal() {
    modal.classList.remove("visible");
    modal.setAttribute("aria-hidden","true");
    document.body.style.overflow = "";
  }
  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  const dayOne = getData(1);
  if (dayOne.description) {
    document.getElementById("story-copy").textContent = dayOne.description;
  }
  render();
  if (today < firstDay) {
    const days = Math.ceil((firstDay - today) / 86400000);
    document.getElementById("story-heading").textContent = "The countdown has begun…";
    document.getElementById("story-copy").textContent = `The first stop opens in ${days} day${days===1?"":"s"}. Your little Christmas adventure is almost here.`;
  } else if (today > lastDay) {
    document.getElementById("story-heading").textContent = "The journey is complete!";
    document.getElementById("story-copy").textContent = "The little Christmas Grand Prix has reached its finish line. Thank you for taking this journey.";
  }
})();
