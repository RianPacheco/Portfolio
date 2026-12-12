const hamburguer = document.querySelector('.hamburguer')
const navList = document.querySelector('.navlist')

hamburguer.addEventListener('click', () =>{
  hamburguer.classList.toggle('active')
  navList.classList.toggle('active')
})

navList.addEventListener('click', () =>{
  navList.classList.toggle('active')
  hamburguer.classList.toggle('active')
})

// Carrosel 

//variaveis

        const slider = document.querySelector('.carrosel-slider');
        const btnEsquerda = document.querySelector('.seta_esquerda');
        const btnDireita = document.querySelector('.seta_direita');

        let scrollAmount = 0;

        btnEsquerda.addEventListener('click', () => {
            scrollAmount -= 250;
            slider.scrollTo({
                top: 0,
                left: scrollAmount,
                behavior: 'smooth'
            });
        });

        btnDireita.addEventListener('click', () => {
            scrollAmount += 250;
            slider.scrollTo({
                top: 0,
                left: scrollAmount,
                behavior: 'smooth'
            });
        });
