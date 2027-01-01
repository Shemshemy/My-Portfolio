async function loadCredentialsLedger() {
  const ledger = document.getElementById('credentialsLedger');
  if (!ledger) return;
  try {
    const response = await fetch('/api/credentials');
    const data = await response.json();
    if (!response.ok || !data.success || !Array.isArray(data.credentials)) return;
    const entries = data.credentials.map(entry => {
      const row = document.createElement('div');
      row.className = 'flex items-start justify-between gap-4 text-sm';
      const details = document.createElement('div');
      const title = document.createElement('p');
      title.className = 'font-semibold text-zinc-900';
      title.textContent = entry.title;
      const institution = document.createElement('p');
      institution.className = 'text-zinc-500 text-xs';
      institution.textContent = entry.institution;
      details.append(title, institution);
      const period = document.createElement('span');
      period.className = 'font-mono-tech text-xs text-zinc-500 shrink-0';
      period.textContent = entry.period || entry.credential_type;
      row.append(details, period);
      return row;
    });
    ledger.replaceChildren(...entries);
  } catch (error) {
    // Keep the rest of the About section visible if credentials cannot load.
  }
}

loadCredentialsLedger();
