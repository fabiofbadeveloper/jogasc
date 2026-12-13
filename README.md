# JOGASC

Um jogo de plataforma em 80 colunas. Tudo o que aparece no monitor, do herói aos vaga-lumes, pode ser copiado como texto.

Jogue no navegador: https://fabiofbadeveloper.github.io/jogasc/

## Jogar

Abra o `index.html` ou use o link acima. Pressione **Enter** para começar. Corra com as setas ou A/D e pule com Espaço, Z, W ou ↑. Solte a tecla mais cedo para um salto curto. Caia sobre os inimigos e alcance a bandeira.

- **Esc** pausa e continua. O jogo também pausa quando a janela perde o foco.
- **M** liga ou desliga o som. **C** copia a tela. Use **Selecionar texto** para congelar o quadro e copiar só uma parte.
- Toque em **+** para marcar o ponto de retorno. O sinal vira **\*** e aparece a mensagem `RETORNO`.
- Procure as letras entre colchetes. O rodapé mostra o que você já pegou, como `[JO_A__]`. Complete **JOGASC** em qualquer ordem para ganhar uma vida extra por fase. As letras continuam com você ao perder uma vida e a coleção recomeça na fase seguinte.

## Celular

Toque em **Jogar**. Segure ◀ ou ▶ com um dedo e use **Pular** com o outro. Vire o celular na horizontal para ler melhor as 80 colunas. **Pausa** interrompe a partida e **Voltar** retoma.

## Fases

1. **Vale verde** apresenta os blocos, os inimigos e os saltos.
2. **Luz no jardim** amplia o percurso e acende detalhes em âmbar.
3. **Biblioteca** tem livros que servem de plataformas. Pegue J, G e S para transformar pontos em pontes de sinais de igual. A primeira fica sobre chão seguro. As seguintes cobrem buracos. Suba nas estantes para buscar O, A e C. As pontes permanecem abertas quando você perde uma vida.

## Recordes e conquistas

Abra **Recordes e conquistas por fase** para ver o melhor tempo geral e o melhor tempo com a palavra completa. O cronômetro inclui o tempo de recuperação ao perder vidas e para durante as pausas. A estrela ★ marca uma fase concluída com todas as letras e sem perder vidas. Os dados ficam no navegador. Se o armazenamento estiver bloqueado, valem apenas pela sessão.

Segure **+** por cinco segundos para treinar na fase 2. Na fase 2, solte e segure **+** de novo por cinco segundos para ir à fase 3. Soltar antes do fim da contagem cancela o atalho. Os tempos de treino aparecem em linhas separadas e não rendem estrelas nem alteram o recorde de pontos da campanha.

## Teste

Com Node.js instalado, execute `node tests/campanha.cjs` na pasta do projeto. O teste reproduz uma partida a 60 quadros por segundo e verifica a vitória, as 18 letras e os recordes. Se mudar a física ou os mapas, as sequências de saltos podem precisar de ajustes.
