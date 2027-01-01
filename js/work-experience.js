// Keep the About ledger in sync with the admin's published entries.
async function loadWorkExperienceLedger() {
  const ledger = document.getElementById('workExperienceLedger');
  if (!ledger) return;
  try {
    const response = await fetch('/api/work-experience');
    const data = await response.json();
    if (!response.ok || !data.success || !Array.isArray(data.entries)) return;
    const entries = data.entries.map(entry => {
      const row = document.createElement('article');
      row.className = 'py-7 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4';
      const content = document.createElement('div');
      content.className = 'max-w-lg';
      const title = document.createElement('h3');
      title.className = 'font-display text-2xl sm:text-3xl uppercase tracking-tight text-zinc-900 leading-[1.05] mb-1';
      title.textContent = entry.role;
      const meta = document.createElement('p');
      meta.className = 'font-mono-tech text-[11px] uppercase tracking-[0.12em] text-zinc-500 mb-3';
      meta.textContent = [entry.organization, entry.location].filter(Boolean).join(' • ');
      const description = document.createElement('p');
      description.className = 'text-sm sm:text-[15px] leading-relaxed text-zinc-600';
      description.style.whiteSpace = 'pre-wrap';
      description.textContent = entry.description;
      const period = document.createElement('span');
      period.className = 'font-mono-tech text-xs font-medium px-3 py-1 bg-zinc-100 text-zinc-800 shrink-0 self-start';
      period.textContent = entry.period;
      content.append(title, meta, description);
      row.append(content, period);
      return row;
    });
    ledger.replaceChildren(...entries);
  } catch (error) {
    // Keep the existing static ledger visible while the service is unavailable.
  }
}

loadWorkExperienceLedger();
