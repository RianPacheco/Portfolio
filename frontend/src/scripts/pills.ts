// Pílulas de foto no texto do Sobre: cada uma alterna as próprias imagens (uma de cada vez), só enquanto está na tela.
export function initPills(root: HTMLElement) {
  const pills = [...root.querySelectorAll<HTMLElement>('.pill')];
  let timer = 0, turn = 0;
  const tick = () => {
    const imgs = pills[turn++ % pills.length]?.querySelectorAll('img');
    if (!imgs || imgs.length < 2) return;
    const i = [...imgs].findIndex((m) => m.classList.contains('on'));
    imgs[i].classList.remove('on'); imgs[(i + 1) % imgs.length].classList.add('on');
  };
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting && !document.documentElement.classList.contains('reduced')) timer = window.setInterval(tick, 900);
  }).observe(root);
}
