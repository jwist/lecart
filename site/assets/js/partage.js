// The "Copier le lien" button of the share links (partials/lecture/partage.html).
// The clipboard API first; where a browser refuses it, the older way (select a hidden field and copy).
const copier = async texte => {
  try { await navigator.clipboard.writeText(texte); return true; } catch (e) {}
  const champ = Object.assign(document.createElement('textarea'), { value: texte, readOnly: true });
  champ.style.cssText = 'position:fixed;opacity:0;top:0';
  document.body.append(champ); champ.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  champ.remove(); return ok;
};
document.querySelectorAll('.partage-copier').forEach(b => b.addEventListener('click', async () => {
  const ok = b.parentElement.querySelector('.partage-ok');
  ok.textContent = await copier(location.href.split(/[?#]/)[0]) ? 'Lien copié' : 'Copie impossible';
  setTimeout(() => { ok.textContent = ''; }, 2000);
}));
