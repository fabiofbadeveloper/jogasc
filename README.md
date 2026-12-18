# JOGASC

Um jogo de plataforma em 80 colunas. Tudo o que aparece no monitor, do herói aos vaga-lumes, pode ser copiado como texto.

Jogue no navegador: https://fabiofbadeveloper.github.io/jogasc/

## Jogar

Abra o `index.html` ou use o link acima. Pressione **Enter** para começar. Corra com as setas ou A/D e pule com Espaço, Z, W ou ↑. Solte a tecla mais cedo para um salto curto. Caia sobre os inimigos e caminhe até o terminal no fim de cada fase.

- **Esc** pausa e continua. O jogo também pausa quando a janela perde o foco.
- **M** liga ou desliga o som. **C** copia a tela. Use **Selecionar texto** para congelar o quadro e copiar só uma parte.
- Toque em **+** para marcar o ponto de retorno. O sinal vira **\*** e aparece a mensagem `RETORNO`.
- Procure as letras entre colchetes. O rodapé mostra o que você já pegou, como `[JO_A__]`. Complete **JOGASC** em qualquer ordem para ganhar uma vida extra por fase. As letras continuam com você ao perder uma vida e a coleção recomeça na fase seguinte.

## Celular

Toque em **Jogar**. Segure ◀ ou ▶ com um dedo e use **Pular** com o outro. Vire o celular na horizontal para ler melhor as 80 colunas. **Pausa** interrompe a partida e **Voltar** retoma.

## Terminal BYTE 256

No fim do Vale Verde, forme uma peça **256** para abrir o jardim. Use as setas, WASD ou os quatro botões de toque. Cada comando desliza todas as peças até uma borda do painel 4×4. Duas peças iguais se juntam e dobram de valor uma vez por jogada. A peça nova aparece entre colchetes.

Se faltar espaço e não houver mais combinações, pressione **Enter** ou toque em **Tentar**. Para recomeçar o painel durante a partida, use **R** ou **Reiniciar painel**. Você mantém as vidas, as letras e os pontos. O cronômetro continua até formar 256. Os tempos antigos do Vale Verde ficam separados porque não incluíam o painel.

## Fases

1. **Vale verde** apresenta os blocos, os inimigos e os saltos.
2. **Luz no jardim** amplia o percurso e acende detalhes em âmbar.
3. **Biblioteca** tem livros que servem de plataformas. Pegue J, G e S para transformar pontos em pontes de sinais de igual. A primeira fica sobre chão seguro. As seguintes cobrem buracos. Suba nas estantes para buscar O, A e C. As pontes permanecem abertas quando você perde uma vida.
4. **Vitral** fecha a campanha numa nave de vidro. O chão é mosaico, as passarelas são lâminas de vidro e o teto alterna vitrais em ouro, rosa e água-marinha. No fim, o guardião patrulha a abside. Pise nele três vezes para abrir a porta e revelar o terminal Prisma. Morrer no meio da luta devolve os três passos. Se ele cair e você perder uma vida em seguida, a porta continua aberta.

## Recordes e conquistas

Abra **Recordes e conquistas por fase** para ver o melhor tempo geral e o melhor tempo com a palavra completa. O cronômetro inclui o tempo de recuperação ao perder vidas e para durante as pausas. A estrela ★ marca uma fase concluída com todas as letras e sem perder vidas. Os dados ficam no navegador. Se o armazenamento estiver bloqueado, valem apenas pela sessão.

Depois de completar o BYTE 256 pela primeira vez, segure **+** por cinco segundos na tela inicial ou no percurso da fase 1 para treinar na fase 2. Na fase 2, solte e segure de novo para ir à fase 3. Na fase 3, mais uma vez para a fase 4. Na fase 4, o mesmo atalho volta à fase 2. Soltar antes do fim da contagem cancela o atalho. Os tempos de treino aparecem em linhas separadas e não rendem estrelas nem alteram o recorde de pontos da campanha.

## Teste

Com Node.js instalado, execute `node tests/campanha.cjs` na pasta do projeto. O teste reproduz as três primeiras fases a 60 quadros por segundo e verifica as 18 letras, os recordes e o atalho até a fase 4. A luta com o guardião fica para o jogo manual. Se mudar a física ou os mapas, as sequências de saltos podem precisar de ajustes.
