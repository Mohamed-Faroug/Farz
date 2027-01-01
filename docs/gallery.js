const arabic = document.documentElement.lang === 'ar';
const stage = document.querySelector('.stage');
const preview = stage.querySelector('.device');
const views = [
  ['home','Home','الرئيسية','#ffb173'],
  ['swipe','Swipe','الفرز','#b9decb'],
  ['random','Random','جولة عشوائية','#cfbff1'],
  ['video','Video','الفيديو','#ffce9a'],
  ['stats','Statistics','الإحصاءات','#b6d7ec'],
  ['language','Language','اللغة','#fad0c1']
];
let index = 0;
function move(step) {
  index = (index + step + views.length) % views.length;
  const [file,en,ar,color] = views[index];
  preview.src = 'media/' + (arabic ? 'ar' : 'en') + '/' + file + '.png';
  preview.alt = arabic ? ar : en;
  stage.style.backgroundColor = color;
  stage.querySelector('span').textContent = preview.alt + ' · ' + (index + 1) + ' / ' + views.length;
}
const [prev,next] = stage.querySelectorAll('button');
prev.onclick = () => move(-1);
next.onclick = () => move(1);
let start;
stage.addEventListener('pointerdown', e => { start = e.clientX; });
stage.addEventListener('pointercancel', () => { start = undefined; });
stage.addEventListener('pointerup', e => {
  const dx = e.clientX - start;
  if (Math.abs(dx) > 45) move(Math.sign(dx) * (arabic ? 1 : -1));
  start = undefined;
});
const dialog = document.querySelector('dialog');
const video = dialog.querySelector('video');
document.querySelector('.play').onclick = () => {
  dialog.showModal();
  video.play().catch(() => video.focus());
};
dialog.querySelector('.close').onclick = () => dialog.close();
dialog.onclose = () => video.pause();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };

