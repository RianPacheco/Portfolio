// Linha que se desenha com a rolagem DENTRO do FAQ (components/ScrollLine.astro, usada em Faq.astro). Para trocar pelo traço do Rian:
// edite `d` (viewBox 1440x860, desktop) e `dMobile` (viewBox 28x900 (só a calha esquerda, ≤820 px)). pathLength=1 normaliza: qualquer forma funciona.
export const scrollLine = {
  d: 'M500 -10 C 520 80 470 160 500 240 C 530 330 560 400 480 470 C 400 540 250 520 230 440 C 210 360 340 340 360 430 C 380 520 330 600 400 660 C 470 720 600 770 780 780 C 960 790 1120 800 1300 760 C 1380 742 1440 756 1470 770',
  dMobile: 'M8 -10 C 12 60 4 120 8 200 C 12 280 4 340 8 420 C 12 500 4 560 8 640 C 12 720 4 780 8 860 C 11 900 8 910 8 920',
  larguraDesktop: 14,
  larguraMobile: 7,
};
