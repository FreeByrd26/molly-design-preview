/* Feedback bar for the shared preview: Molly picks one of three answers, adds a note,
   and it posts to FreeByrd's form receiver (fb-forms), which emails Cam. */
(function () {
  const ENDPOINT = 'https://fb-forms-free-byrd.vercel.app/api/submit';
  const SITE = 'freebyrd26.github.io';
  const KEY = 'molly-design-decision-round2';
  const CHOICES = [
    { id: 'love', label: 'I love it and want to use it!', note: 'Anything you want us to know before it goes live? (optional)' },
    { id: 'changes', label: 'Needs changes', note: 'What would you like changed? Colors, photos, words, anything.' },
    { id: 'keep', label: 'Keep what I have', note: 'Totally fine! Anything you want to share? (optional)' }
  ];

  const css = `
  .dz{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:60;width:min(760px,calc(100% - 24px));background:#fbf8f4;color:#2f2638;border-radius:22px;box-shadow:0 24px 60px -24px #2f2638aa,0 0 0 1px #cdb7e4;padding:16px 18px;font:16px/1.45 Jost,system-ui,sans-serif}
  .dz h4{margin:0 0 2px;font:400 clamp(22px,2.4vw,28px)/1.1 "Cormorant Garamond",Georgia,serif;color:#5b4570}
  .dz p{margin:0 0 12px;font-size:15px;color:#6c6175}
  .dz .ch{display:flex;flex-wrap:wrap;gap:8px}
  .dz button{min-height:46px;padding:0 18px;border-radius:999px;border:1px solid #a98cc9;background:#fff;color:#463357;font:600 15px Jost,sans-serif;cursor:pointer}
  .dz button[aria-pressed=true]{background:#5b4570;color:#fff;border-color:#5b4570}
  .dz button.love{background:#f3edf8}
  .dz button.love[aria-pressed=true]{background:#5b4570;border-color:#5b4570}
  .dz .more{display:none;margin-top:12px;gap:10px}
  .dz.open .more{display:grid}
  .dz label{font-weight:700;font-size:15px}
  .dz textarea{width:100%;min-height:84px;border-radius:14px;border:1px solid #cdb7e4;padding:10px 12px;font:16px/1.4 Jost,sans-serif;resize:vertical;background:#fff;color:#2f2638}
  .dz .send{justify-self:start;background:#5b4570;color:#fff;border-color:#5b4570}
  .dz .err{color:#a0153e;font-weight:700;font-size:14px}
  .dz .x{position:absolute;top:8px;right:10px;min-height:36px;width:36px;padding:0;border:0;background:none;font-size:20px}
  .dz.min{width:auto;padding:0;background:none;box-shadow:none}
  .dz.min > *{display:none}
  .dz.min .tab{display:inline-flex}
  .dz .tab{display:none;white-space:nowrap;align-items:center;min-height:50px;padding:0 22px;border:0;background:#5b4570;color:#fff;box-shadow:0 14px 30px -12px #2f2638aa}
  .dz .hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
  footer{padding-bottom:120px!important}
  @media(max-width:600px){.dz{bottom:10px;padding:14px}.dz button{flex:1 1 100%}}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const box = document.createElement('aside');
  box.className = 'dz';
  box.setAttribute('aria-label', 'Tell us what you think');
  box.innerHTML = `
    <button class="x" type="button" aria-label="Hide this box">×</button>
    <h4>Molly, your changes are in.</h4>
    <p>New clients now go to your chair, then services, then your form, then booking. Lighter blur, and no Book now at the top. Have a look, then tell me what you think.</p>
    <div class="ch" role="group" aria-label="Your answer">
      ${CHOICES.map(c => `<button type="button" class="${c.id}" data-id="${c.id}" aria-pressed="false">${c.label}</button>`).join('')}
    </div>
    <form class="more" novalidate>
      <label for="dzNote" id="dzLabel"></label>
      <textarea id="dzNote" name="note"></textarea>
      <input class="hp" type="text" name="fb_hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="send" type="submit">Send to Cam</button>
      <span class="err" role="alert"></span>
    </form>
    <button class="tab" type="button">Tell Cam what you think</button>`;
  document.body.appendChild(box);
  // only the home page opens the full box; the client path pages start with the small tab
  if (!/\/molly-design-preview\/(index\.html)?$/.test(location.pathname)) box.classList.add('min');

  const q = s => box.querySelector(s);
  const btns = [...box.querySelectorAll('.ch button')];
  const note = q('#dzNote');
  const err = q('.err');
  let choice = null;

  const done = picked => {
    const c = CHOICES.find(x => x.id === picked);
    box.classList.remove('open');
    box.innerHTML = `<button class="x" type="button" aria-label="Hide this box">×</button>
      <h4>Got it, thank you!</h4>
      <p style="margin:0">You picked <b>${c ? c.label : 'an answer'}</b>. Cam will be in touch soon. Changed your mind? Just reply to her email.</p>
      <button class="tab" type="button">Your answer was sent ✓</button>`;
    q('.x').addEventListener('click', () => box.classList.add('min'));
    q('.tab').addEventListener('click', () => box.classList.remove('min'));
  };

  try {
    const saved = localStorage.getItem(KEY);
    if (saved) { done(saved); return; }
  } catch (e) { /* storage blocked: just show the bar */ }

  btns.forEach(b => b.addEventListener('click', () => {
    choice = b.dataset.id;
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    q('#dzLabel').textContent = CHOICES.find(c => c.id === choice).note;
    box.classList.add('open');
    err.textContent = '';
    note.focus();
  }));
  q('.x').addEventListener('click', () => box.classList.add('min'));
  q('.tab').addEventListener('click', () => box.classList.remove('min'));

  q('form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!choice) return;
    const c = CHOICES.find(x => x.id === choice);
    if (choice === 'changes' && !note.value.trim()) {
      err.textContent = 'Tell us what to change so we can get it right.';
      note.focus();
      return;
    }
    const send = q('.send');
    send.disabled = true;
    send.textContent = 'Sending…';
    err.textContent = '';
    try {
      const r = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          site: SITE,
          page: location.pathname,
          form_name: 'Molly Hair Designs: free design decision (round 2)',
          fields: {
            Client: 'Molly Maguire (Molly Hair Designs)',
            Decision: c.label,
            Notes: note.value.trim() || '(none)',
            fb_hp: q('.hp').value
          },
          submitted_at: new Date().toISOString()
        })
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok || !out.ok) throw new Error(out.error || 'send failed');
      try { localStorage.setItem(KEY, choice); } catch (x) { /* fine */ }
      done(choice);
    } catch (x) {
      send.disabled = false;
      send.textContent = 'Send to Cam';
      err.textContent = "That didn't go through. Please try again, or just text or email Cam your answer.";
    }
  });
})();
