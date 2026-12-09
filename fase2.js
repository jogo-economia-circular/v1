// =====================================================================
//  CICLO VERDE - FASE 2 (transformando resíduos em materiais)
//  Jogo de combinar peças (minimo): você troca duas peças vizinhas para juntar
//  3 ou mais iguais. Cada peça que some GASTA 1 resíduo do seu estoque (guardado
//  na Fase 1) e vira progresso de um material de construção.
//  Este arquivo é carregado ANTES do main.js (veja o index.html).
//  Organização: constantes -> lógica do tabuleiro -> desenho -> cena
// =====================================================================


// ---------------------------------------------------------------------
//  CONSTANTES
// ---------------------------------------------------------------------
const F2_COLS = 7;                 // colunas do tabuleiro
const F2_LINS = 6;                 // linhas do tabuleiro
const F2_CELULA = 64;              // tamanho de cada casa, em pixels
const F2_BX = 46;                  // canto superior esquerdo do tabuleiro (x)
const F2_BY = 215;                 // canto superior esquerdo do tabuleiro (y)

const F2_PECAS_POR_MATERIAL = 4;   // quantas peças iguais viram 1 material de construção
const F2_PONTOS_PECA = 5;          // pontos verdes por peça que some
const F2_DEBUG_RESIDUOS = 0;       // para TESTAR: se maior que 0, o estoque de cada resíduo sobe até esse valor

// Os 4 tipos de peça. "material" diz qual material cada resíduo produz.
const F2_TIPOS = [
  { chave: "plastico", imagem: "garrafa-pet",    nome: "PLÁSTICO", cor: 0xffcdd2, material: "vigas" },
  { chave: "vidro",    imagem: "cacos-vidro",    nome: "VIDRO",    cor: 0xc8e6c9, material: "cimento" },
  { chave: "papel",    imagem: "papel-amassado", nome: "PAPEL",    cor: 0xbbdefb, material: "tijolos" },
  { chave: "metal",    imagem: "lata",           nome: "METAL",    cor: 0xfff9c4, material: "barras" }
];

// Os 4 materiais de construção (a ordem é a mesma da sua tela de referência).
const F2_MATERIAIS = [
  { chave: "vigas",   nome: "VIGAS",   origem: "do plástico", singular: "viga",            cor: 0xc58b4b },
  { chave: "barras",  nome: "BARRAS",  origem: "do metal",    singular: "barra de metal",  cor: 0x78909c },
  { chave: "tijolos", nome: "TIJOLOS", origem: "do papel",    singular: "tijolo",          cor: 0xd2693a },
  { chave: "cimento", nome: "CIMENTO", origem: "do vidro",    singular: "saco de cimento", cor: 0x66bb6a }
];


// =====================================================================
//  LÓGICA DO TABULEIRO (sem Phaser: só números e listas)
//  A "grade" é uma matriz F2_LINS x F2_COLS. Cada casa guarda o índice do tipo
//  da peça (0 a 3, posição em F2_TIPOS) ou -1 se estiver vazia.
// =====================================================================

/*
  f2AcharCombinacoes(grade)
  O que faz:   procura sequências de 3 ou mais peças iguais, na horizontal e na vertical.
  Devolve:     uma lista de casas {r, c} (linha e coluna) que fazem parte de alguma
               sequência, sem repetir casas (um "L" ou "T" conta cada casa uma vez).
  Chamada por: f2GerarGrade(), f2ExisteJogada() e f2Jogada().
*/
function f2AcharCombinacoes(grade) {
  const marcadas = new Set();

  // horizontais: percorre cada linha e vê onde a sequência de iguais termina
  for (let r = 0; r < F2_LINS; r++) {
    let ini = 0;
    for (let c = 1; c <= F2_COLS; c++) {
      if (c === F2_COLS || grade[r][c] !== grade[r][ini]) { // verifica se chegou ao fim da linha ou se a peça atual é diferente da peça em sequência
        if (c - ini >= 3 && grade[r][ini] !== -1) { // se for uma seq de pelo menos 3 e não dor de -1 (vazio)
          for (let k = ini; k < c; k++) marcadas.add(r + "," + k);
        }
        ini = c;
      }
    }
  }

  // verticais: o mesmo, coluna por coluna
  for (let c = 0; c < F2_COLS; c++) {
    let ini = 0;
    for (let r = 1; r <= F2_LINS; r++) {
      if (r === F2_LINS || grade[r][c] !== grade[ini][c]) {
        if (r - ini >= 3 && grade[ini][c] !== -1) {
          for (let k = ini; k < r; k++) marcadas.add(k + "," + c);
        }
        ini = r;
      }
    }
  }

  return Array.from(marcadas).map((s) => {
    const partes = s.split(",").map(Number);
    return { r: partes[0], c: partes[1] };
  });
}

/*
  f2TrocarNaGrade(grade, a, b)
  O que faz:   troca o conteúdo de duas casas da grade (como um swap em C++).
  Recebe:      a e b = as casas, no formato {r, c}.
  Chamada por: f2ExisteJogada() e f2Jogada().
*/
function f2TrocarNaGrade(grade, a, b) {
  const temp = grade[a.r][a.c];
  grade[a.r][a.c] = grade[b.r][b.c];
  grade[b.r][b.c] = temp;
}

/*
  f2ExisteJogada(grade)
  O que faz:   testa todas as trocas possíveis entre casas vizinhas (cada casa com a da
               direita e com a de baixo) e vê se alguma forma uma combinação. Desfaz
               cada troca de teste. Serve para saber se o jogador ficou "sem jogadas".
  Devolve:     true se existe pelo menos uma jogada.
  Chamada por: f2GerarGrade() e f2Jogada().
*/
function f2ExisteJogada(grade) {
  for (let r = 0; r < F2_LINS; r++) {
    for (let c = 0; c < F2_COLS; c++) {
      const vizinhos = [];
      if (c + 1 < F2_COLS) vizinhos.push({ r: r, c: c + 1 });
      if (r + 1 < F2_LINS) vizinhos.push({ r: r + 1, c: c });

      for (const v of vizinhos) {
        f2TrocarNaGrade(grade, { r: r, c: c }, v);
        const achou = f2AcharCombinacoes(grade).length > 0;
        f2TrocarNaGrade(grade, { r: r, c: c }, v);
        if (achou) return true;
      }
    }
  }
  return false;
}

/*
  f2GerarGrade()
  O que faz:   cria um tabuleiro novo com peças aleatórias, sem nenhuma combinação
               pronta (para nada sumir sozinho no começo) e com pelo menos uma jogada
               possível. Ao sortear cada peça, repete o sorteio se ela formasse 3 iguais
               com as duas peças à esquerda ou as duas de cima. Se o resultado não tiver
               nenhuma jogada, refaz tudo (até 100 tentativas).
  Devolve:     a grade (matriz de índices de tipo).
  Chamada por: criarFase2() e f2Embaralhar().
*/
// Função responsável por gerar a grade inicial do jogo
function f2GerarGrade() {

  let g = null; // Variável que armazenará a matriz do tabuleiro

  // Tenta gerar uma grade até 100 vezes
  for (let tentativa = 0; tentativa < 100; tentativa++) {

    g = []; // Cria uma nova matriz vazia a cada tentativa

    // Percorre todas as linhas da grade
    for (let r = 0; r < F2_LINS; r++) {

      g.push([]); // Cria uma nova linha vazia na matriz

      // Percorre todas as colunas da linha atual
      for (let c = 0; c < F2_COLS; c++) {

        let t; // Armazenará o tipo da peça que será colocada

        // Sorteia um tipo de peça até encontrar um que não forme
        // uma combinação de três peças iguais consecutivas
        do {

          // Gera um número inteiro aleatório entre 0 e F2_TIPOS.length - 1
          t = Math.floor(Math.random() * F2_TIPOS.length);

        } while (

          // Verifica se as duas peças anteriores da mesma linha
          // são iguais à peça sorteada (formaria 3 na horizontal)
          (c >= 2 && g[r][c - 1] === t && g[r][c - 2] === t) ||

          // Verifica se as duas peças anteriores da mesma coluna
          // são iguais à peça sorteada (formaria 3 na vertical)
          (r >= 2 && g[r - 1][c] === t && g[r - 2][c] === t)

        );

        // Adiciona a peça sorteada à posição atual da linha
        g[r].push(t);
      }
    }

    // Verifica se existe pelo menos uma jogada possível na grade
    // Se existir, retorna a matriz gerada e encerra a função
    if (f2ExisteJogada(g)) return g;
  }

  // Se nenhuma das 100 tentativas encontrar uma jogada possível,
  // retorna a última grade gerada
  return g;
}

/*
  f2Compactar(grade)
  O que faz:   faz as peças "caírem" na grade: em cada coluna, empurra as peças para
               baixo, preenchendo os buracos. Ao final, as casas vazias ficam todas no
               topo de cada coluna (continuam com -1, para serem preenchidas depois).
  Devolve:     { quedas, vazias }
               quedas = lista de {c, de, para}: a peça da coluna c desceu da linha "de" até "para";
               vazias = lista de {r, c, total}: casas vazias que sobraram no topo
               ("total" = quantas casas vazias há naquela coluna).
  Chamada por: f2CairEPreencher().
*/
// Função responsável por compactar a grade,
// fazendo as peças caírem para preencher os espaços vazios.
function f2Compactar(grade) {

  // Array que armazenará as informações das peças que precisam cair
  const quedas = [];

  // Array que armazenará as posições que continuarão vazias
  const vazias = [];

  // Percorre todas as colunas da grade
  for (let c = 0; c < F2_COLS; c++) {

    // Define a próxima posição disponível para receber uma peça.
    // Começa na última linha (parte inferior da grade).
    let destino = F2_LINS - 1;

    // Percorre a coluna atual de baixo para cima
    for (let r = F2_LINS - 1; r >= 0; r--) {

      // Verifica se a posição atual NÃO está vazia (-1)
      if (grade[r][c] !== -1) {

        // Verifica se a peça precisa mudar de posição
        if (r !== destino) {

          // Move a peça para a posição de destino
          grade[destino][c] = grade[r][c];

          // Marca a posição antiga como vazia (-1)
          grade[r][c] = -1;

          // Registra as informações da queda:
          // coluna (c), posição de origem (de) e posição de destino (para)
          quedas.push({ c: c, de: r, para: destino });
        }

        // Atualiza o destino para a posição imediatamente acima,
        // pois a posição atual já foi ocupada por uma peça
        destino--;
      }
    }

    // Percorre as posições que sobraram vazias no topo da coluna
    for (let r = destino; r >= 0; r--) {

      // Registra cada posição vazia, sua coluna e a quantidade
      // total de espaços vazios existentes naquela coluna
      vazias.push({ r: r, c: c, total: destino + 1 });
    }
  }

  // Retorna os dois arrays:
  // quedas = peças que precisam cair
  // vazias = posições que precisam receber novas peças
  return { quedas: quedas, vazias: vazias };
}

/*
  f2FaltaResiduo(combos, grade)
  O que faz:   confere se o estoque de resíduos (gameState.residuos) cobre as peças
               que sumiriam nesta jogada: cada peça que some gasta 1 resíduo do seu tipo.
  Recebe:      combos = lista de casas {r, c} que sumiriam; grade = a grade atual.
  Devolve:     o tipo (objeto de F2_TIPOS) que não tem estoque suficiente, ou null se está tudo certo.
  Chamada por: f2Jogada().
*/
// Função que verifica se o jogador possui resíduos suficientes
// para eliminar as peças das combinações encontradas.


function f2FaltaResiduo(combos, grade) {

  // Cria um array com a mesma quantidade de posições de F2_TIPOS,
  // inicializando todas as contagens com zero.
  // Cada posição armazenará quantas peças de determinado tipo
  // aparecem nas combinações.
  const contagem = F2_TIPOS.map(() => 0);

  // Percorre todas as posições que fazem parte das combinações
  combos.forEach((casa) => {

    // Acessa o tipo da peça na posição indicada pela combinação
    // e incrementa sua quantidade no array contagem.
    contagem[grade[casa.r][casa.c]] += 1;

  });

  // Percorre todos os tipos de resíduos existentes no jogo
  for (let i = 0; i < F2_TIPOS.length; i++) {

    // Compara a quantidade necessária para a combinação
    // com a quantidade de resíduos que o jogador possui.
    if (contagem[i] > gameState.residuos[F2_TIPOS[i].chave])

      // Se a quantidade necessária for maior que a disponível,
      // retorna o tipo de resíduo que está faltando.
      return F2_TIPOS[i];
  }

  // Se todos os tipos tiverem quantidade suficiente,
  // retorna null, indicando que não falta nenhum resíduo.
  return null;
}


// =====================================================================
//  FUNÇÕES AUXILIARES (posição, animação, som)
// =====================================================================

/*
  f2Pos(r, c)
  O que faz:   converte uma casa (linha, coluna) na posição, em pixels, do CENTRO dela na tela.
  Chamada por: quase todas as funções que desenham ou animam peças.
*/
function f2Pos(r, c) {
  return {
    x: F2_BX + c * F2_CELULA + F2_CELULA / 2,
    y: F2_BY + r * F2_CELULA + F2_CELULA / 2
  };
}

/*
  f2CelulaEm(x, y)
  O que faz:   faz a conta inversa: dada uma posição na tela, descobre em qual casa do
               tabuleiro ela está.
  Devolve:     {r, c}, ou null se a posição está fora do tabuleiro.
  Chamada por: o evento de pointerdown, dentro de criarFase2().
*/
function f2CelulaEm(x, y) {
  const c = Math.floor((x - F2_BX) / F2_CELULA);
  const r = Math.floor((y - F2_BY) / F2_CELULA);
  if (r < 0 || r >= F2_LINS || c < 0 || c >= F2_COLS) return null;
  return { r: r, c: c };
}

/*
  f2Tween(cena, config)
  O que faz:   inicia uma animação (tween) e devolve uma PROMESSA que se cumpre quando a
               animação termina. Isso permite escrever "await f2Tween(...)", que significa
               "espere esta animação acabar e só então continue". É o que deixa o código das
               jogadas em ordem: trocar, esperar, apagar, esperar, cair, esperar...
  Recebe:      config = o mesmo objeto que usaríamos em cena.tweens.add({...}).
  Chamada por: todas as funções de animação do tabuleiro.
*/
function f2Tween(cena, config) {
  return new Promise((resolve) => {
    cena.tweens.add(Object.assign({}, config, { onComplete: () => resolve() }));
  });
}

/*
  f2Som(cena, tipo)
  O que faz:   toca um efeito sonoro usando a tocarSom() do main.js, se ela existir
  Chamada por: f2LimparCombinacoes().
*/
function f2Som(cena, tipo) {
  if (typeof tocarSom === "function") tocarSom(cena, tipo);
}

/*
  f2Material(chave)
  O que faz:   encontra o material (em F2_MATERIAIS) pela sua chave ("vigas", "barras"...).
  Chamada por: f2LimparCombinacoes().
*/
function f2Material(chave) {
  return F2_MATERIAIS.find((m) => m.chave === chave);
}


// =====================================================================
//  DESENHO DA TELA
// =====================================================================

/*
  precarregarFase2()
  O que faz:   carrega as 4 imagens das peças. Se você começou pela Fase 1, elas já estão
               carregadas e o Phaser simplesmente pula; se começou direto pela Fase 2
               (para testar), elas são carregadas aqui.
  Chamada por: o Phaser, antes de criarFase2().
*/
function precarregarFase2() {
  F2_TIPOS.forEach((t) => {
    this.load.image(t.imagem, "assets/" + t.imagem + ".png");
  });
}

/*
  f2DesenharTabuleiro(cena)
  O que faz:   desenha o "fundo" do tabuleiro: um painel azul de cantos arredondados,
               com sombra e borda branca, e uma casinha clara arredondada para cada
               posição (7 x 6).
  Chamada por: criarFase2().
*/
function f2DesenharTabuleiro(cena) {
  const g = cena.add.graphics().setDepth(1);
  const w = F2_COLS * F2_CELULA;
  const h = F2_LINS * F2_CELULA;

  g.fillStyle(0x000000, 0.18);
  g.fillRoundedRect(F2_BX - 8 + 3, F2_BY - 8 + 6, w + 16, h + 16, 22);   // sombra
  g.fillStyle(0x2f7fc1, 0.92);
  g.fillRoundedRect(F2_BX - 8, F2_BY - 8, w + 16, h + 16, 22);           // painel azul
  g.lineStyle(4, 0xffffff, 0.9);
  g.strokeRoundedRect(F2_BX - 8, F2_BY - 8, w + 16, h + 16, 22);         // borda branca

  g.fillStyle(0x8ec9f2, 0.45);
  for (let r = 0; r < F2_LINS; r++) {
    for (let c = 0; c < F2_COLS; c++) {
      g.fillRoundedRect(F2_BX + c * F2_CELULA + 3, F2_BY + r * F2_CELULA + 3,
        F2_CELULA - 6, F2_CELULA - 6, 10);
    }
  }
}

/*
  f2CriarPeca(cena, r, c, tipo, yInicial)
  O que faz:   cria a imagem de uma peça na casa (r, c), com ~52 pixels. Guarda o tipo
               na própria imagem (img.tipo).
  Recebe:      tipo = índice em F2_TIPOS; yInicial (opcional) = onde a peça nasce na
               vertical (usado para peças novas que "caem"); se omitido, nasce na casa.
  Devolve:     a imagem criada.
  Chamada por: f2PopularPecas() e f2CairEPreencher().
*/
function f2CriarPeca(cena, r, c, tipo, yInicial) {
  const p = f2Pos(r, c);
  const img = cena.add.image(p.x, (yInicial !== undefined) ? yInicial : p.y, F2_TIPOS[tipo].imagem)
    .setDepth(3);
  img.setScale(52 / Math.max(img.width, img.height));
  img.tipo = tipo;
  return img;
}

/*
  f2PopularPecas(cena)
  O que faz:   cria uma imagem para cada casa da grade atual (cena.f2.grade), guardando-as
               na matriz cena.f2.pecas, e as faz aparecer com um fade, em "onda" a partir
               do canto superior esquerdo.
  Devolve:     uma promessa que se cumpre quando todas apareceram.
  Chamada por: criarFase2() e f2Embaralhar().
*/
function f2PopularPecas(cena) {
  const f = cena.f2;
  const animacoes = [];
  f.pecas = [];

  for (let r = 0; r < F2_LINS; r++) {
    f.pecas.push([]);
    for (let c = 0; c < F2_COLS; c++) {
      const img = f2CriarPeca(cena, r, c, f.grade[r][c]);
      img.setAlpha(0);
      f.pecas[r].push(img);
      animacoes.push(f2Tween(cena, { targets: img, alpha: 1, duration: 250, delay: (r + c) * 25 }));
    }
  }
  return Promise.all(animacoes);
}

/*
  f2DesenharIconeMaterial(cena, chave, cx, cy)
  O que faz:   desenha, por código, o ícone de um material de construção: vigas (madeira
               empilhada), barras (metal), tijolos (parede) ou cimento (saco com folha).
               Depois você pode trocar por imagens, sem mudar a lógica.
  Recebe:      chave = "vigas", "barras", "tijolos" ou "cimento"; cx, cy = centro do ícone.
  Chamada por: f2CriarCartoes().
*/
function f2DesenharIconeMaterial(cena, chave, cx, cy) {
  const g = cena.add.graphics().setDepth(6);

  if (chave === "vigas") {
    g.fillStyle(0xc58b4b, 1);
    g.lineStyle(2, 0x7b5230, 1);
    [[-26, 8, 52], [-26, -6, 52], [-20, -20, 40]].forEach((b) => {
      g.fillRect(cx + b[0], cy + b[1], b[2], 13);
      g.strokeRect(cx + b[0], cy + b[1], b[2], 13);
      g.lineBetween(cx + b[0] + 6, cy + b[1] + 6, cx + b[0] + b[2] - 6, cy + b[1] + 6);   // veio da madeira
    });
  } else if (chave === "barras") {
    g.fillStyle(0x90a4ae, 1);
    g.lineStyle(2, 0x455a64, 1);
    [[-26, 8], [-26, -6], [-20, -20]].forEach((b) => {
      g.fillRect(cx + b[0], cy + b[1], b[0] === -20 ? 40 : 52, 13);
      g.strokeRect(cx + b[0], cy + b[1], b[0] === -20 ? 40 : 52, 13);
      g.fillStyle(0xcfd8dc, 1);
      g.fillRect(cx + b[0] + 2, cy + b[1] + 2, (b[0] === -20 ? 40 : 52) - 4, 3);          // brilho
      g.fillStyle(0x90a4ae, 1);
    });
  } else if (chave === "tijolos") {
    g.fillStyle(0xd2693a, 1);
    g.lineStyle(2, 0x7a3b1d, 1);
    [[-28, -14], [0, -14], [-14, 2], [14, 2], [-28, 18], [0, 18]].forEach((b) => {
      g.fillRect(cx + b[0], cy + b[1], 28, 15);
      g.strokeRect(cx + b[0], cy + b[1], 28, 15);
    });
    } else {                                           // cimento: saco estufado, boca dobrada e uma folha
    const topo = cy - 26, base = cy + 24;

    // corpo do saco: um pouco mais largo no meio, como se estivesse cheio
    const corpo = [
      { x: cx - 19, y: topo + 8 }, { x: cx + 19, y: topo + 8 },
      { x: cx + 24, y: cy + 4 },   { x: cx + 21, y: base },
      { x: cx - 21, y: base },     { x: cx - 24, y: cy + 4 }
    ];
    g.fillStyle(0xbdbdbd, 1);
    g.fillPoints(corpo, true);

    // sombra do lado direito, para dar volume
    g.fillStyle(0x9e9e9e, 1);
    g.fillPoints([
      { x: cx + 10, y: topo + 8 }, { x: cx + 19, y: topo + 8 },
      { x: cx + 24, y: cy + 4 },   { x: cx + 21, y: base },
      { x: cx + 12, y: base }
    ], true);

    g.lineStyle(2, 0x616161, 1);
    g.strokePoints(corpo, true);                     // contorno do saco

    // boca do saco dobrada: uma faixa com a borda de cima em zigue-zague
    const boca = [{ x: cx - 19, y: topo + 8 }];
    for (let i = 0; i <= 6; i++) {
      boca.push({ x: cx - 19 + i * 38 / 6, y: (i % 2 === 0) ? topo : topo + 4 });
    }
    boca.push({ x: cx + 19, y: topo + 8 });
    g.fillStyle(0x8d8d8d, 1);
    g.fillPoints(boca, true);
    g.strokePoints(boca, true);

    // etiqueta clara no meio
    g.fillStyle(0xf5f5f5, 1);
    g.fillRoundedRect(cx - 14, cy - 10, 28, 26, 5);
    g.lineStyle(1.5, 0x9e9e9e, 1);
    g.strokeRoundedRect(cx - 14, cy - 10, 28, 26, 5);

    // a folha, reaproveitando a função dos pontos verdes (main.js)
    desenharFolha(cena, cx, cy + 3, 22);
  }
}

/*
  f2DesenharBarra(g, x, y, w, h, fracao, cor)
  O que faz:   desenha uma barra de progresso arredondada: o fundo cinza translúcido e,
               por cima, a parte preenchida (de 0 a 1 da largura).
  Recebe:      g = o Graphics onde desenhar (é limpo antes); x, y, w, h = posição e tamanho;
               fracao = quanto está cheia (0 a 1); cor = cor do preenchimento.
  Chamada por: f2AtualizarPainel().
*/
function f2DesenharBarra(g, x, y, w, h, fracao, cor) {
  g.clear();
  g.fillStyle(0x000000, 0.15);
  g.fillRoundedRect(x, y, w, h, h / 2);
  if (fracao > 0) {
    g.fillStyle(cor, 1);
    g.fillRoundedRect(x, y, Math.max(h, w * fracao), h, h / 2);
  }
}

/*
  f2CriarPainelSuperior(cena)
  O que faz:   monta o painel de cima: quatro "pílulas" com o ESTOQUE de cada resíduo
               (imagem da peça, nome e quantidade), uma pílula com os pontos verdes totais
               e a dica "Junte 3 ou mais iguais!". Guarda os textos que mudam em cena.f2.
  Chamada por: criarFase2().
*/
function f2CriarPainelSuperior(cena) {
  F2_TIPOS.forEach((t, i) => {
    const x = 10 + i * 132;
    desenharPainel(cena, x, 10, 125, 62, t.cor);

    const img = cena.add.image(x + 30, 42, t.imagem).setDepth(6);
    img.setScale(40 / Math.max(img.width, img.height));

    cena.add.text(x + 56, 24, t.nome, estilo(12, "#37474f", "bold")).setOrigin(0, 0.5).setDepth(6);
    cena.f2.txtResiduos[t.chave] =
      cena.add.text(x + 56, 49, "", estilo(26, "#1b3a2a", "bold")).setOrigin(0, 0.5).setDepth(6);
  });

  desenharPainel(cena, 10, 80, 150, 44, 0xdcedc8);
  desenharFolha(cena, 36, 102, 26);
  cena.f2.txtPontos = cena.add.text(58, 102, "", estilo(24, "#1b3a2a", "bold")).setOrigin(0, 0.5).setDepth(6);

  cena.add.text(176, 102, "Junte 3 ou mais iguais!", estilo(18, "#0d47a1", "bold"))
    .setOrigin(0, 0.5).setDepth(6);
}

/*
  f2CriarCartoes(cena)
  O que faz:   monta a faixa "MATERIAIS DE CONSTRUÇÃO" embaixo do tabuleiro: um cartão para
               cada material, com o ícone, o nome, de qual resíduo vem, a barra de progresso
               (peças acumuladas até o próximo material) e quantos já estão prontos.
               Guarda a barra e os textos de cada cartão em cena.f2.cartoes.
  Chamada por: criarFase2().
*/
function f2CriarCartoes(cena) {
  cena.add.text(270, 628, "MATERIAIS DE CONSTRUÇÃO", estilo(18, "#37474f", "bold"))
    .setOrigin(0.5).setDepth(6);

  F2_MATERIAIS.forEach((m, i) => {
    const x = 12 + i * 129, y = 650, w = 120;
    desenharPainel(cena, x, y, w, 160, 0xfff3e0);
    f2DesenharIconeMaterial(cena, m.chave, x + w / 2, y + 40);

    cena.add.text(x + w / 2, y + 78, m.nome, estilo(16, "#5d4037", "bold")).setOrigin(0.5).setDepth(6);
    cena.add.text(x + w / 2, y + 95, m.origem, estilo(12, "#8d6e63")).setOrigin(0.5).setDepth(6);

    cena.f2.cartoes[m.chave] = {
      x: x + 12, y: y + 106, w: w - 24,
      barra: cena.add.graphics().setDepth(6),
      txtProg: cena.add.text(x + w / 2, y + 133, "", estilo(13, "#5d4037")).setOrigin(0.5).setDepth(6),
      txtProntos: cena.add.text(x + w / 2, y + 149, "", estilo(15, "#e65100", "bold")).setOrigin(0.5).setDepth(6)
    };
  });
}

/*
  f2AtualizarPainel(cena)
  O que faz:   reescreve tudo o que muda durante a fase: o estoque de cada resíduo, os
               pontos verdes e, em cada cartão de material, a barra de progresso, as
               peças acumuladas (x/4) e quantos materiais estão prontos.
  Chamada por: criarFase2() e f2LimparCombinacoes().
*/
function f2AtualizarPainel(cena) {
  F2_TIPOS.forEach((t) => {
    cena.f2.txtResiduos[t.chave].setText(String(gameState.residuos[t.chave]));
  });
  cena.f2.txtPontos.setText(String(gameState.pontosVerdes));

  F2_MATERIAIS.forEach((m) => {
    const cartao = cena.f2.cartoes[m.chave];
    const prog = gameState.progressoMateriais[m.chave];
    f2DesenharBarra(cartao.barra, cartao.x, cartao.y, cartao.w, 12, prog / F2_PECAS_POR_MATERIAL, m.cor);
    cartao.txtProg.setText("peças: " + prog + "/" + F2_PECAS_POR_MATERIAL);
    cartao.txtProntos.setText("Prontos: " + gameState.materiais[m.chave]);
  });
}

/*
  f2Marcar(cena)
  O que faz:   desenha (ou apaga) o contorno amarelo em volta da peça selecionada por toque.
  Chamada por: f2SoltouPonteiro() e f2Desselecionar().
*/
function f2Marcar(cena) {
  const f = cena.f2;
  f.marca.clear();
  if (!f.selecionada) return;

  f.marca.lineStyle(4, 0xffeb3b, 1);
  f.marca.strokeRoundedRect(
    F2_BX + f.selecionada.c * F2_CELULA + 2, F2_BY + f.selecionada.r * F2_CELULA + 2,
    F2_CELULA - 4, F2_CELULA - 4, 12);
}

/*
  f2Desselecionar(cena)
  O que faz:   tira a seleção da peça (se houver) e apaga o contorno.
  Chamada por: f2SoltouPonteiro().
*/
function f2Desselecionar(cena) {
  cena.f2.selecionada = null;
  f2Marcar(cena);
}


// =====================================================================
//  A JOGADA (animações em sequência com async/await)
//  "async function" + "await": a função espera uma animação terminar antes de seguir
//  para a próxima linha, sem travar o jogo (o resto continua rodando).
// =====================================================================

/*
  f2AnimarTroca(cena, a, b)
  O que faz:   troca de lugar as imagens das casas a e b na matriz de peças e as anima
               deslizando uma até a outra (160 ms).
  Devolve:     uma promessa que se cumpre quando a animação termina.
  Chamada por: f2Jogada().
*/
function f2AnimarTroca(cena, a, b) {
  const f = cena.f2;
  const pa = f.pecas[a.r][a.c];
  const pb = f.pecas[b.r][b.c];
  f.pecas[a.r][a.c] = pb;
  f.pecas[b.r][b.c] = pa;

  const posA = f2Pos(a.r, a.c);
  const posB = f2Pos(b.r, b.c);
  return Promise.all([
    f2Tween(cena, { targets: pa, x: posB.x, y: posB.y, duration: 160 }),
    f2Tween(cena, { targets: pb, x: posA.x, y: posA.y, duration: 160 })
  ]);
}

/*
  f2LimparCombinacoes(cena, combos)
  O que faz:   resolve as combinações encontradas:
                 1. conta quantas peças de cada tipo vão sumir;
                 2. gasta esses resíduos do estoque (gameState.residuos) e soma os pontos verdes;
                 3. soma ao progresso do material correspondente; a cada F2_PECAS_POR_MATERIAL
                    peças acumuladas, fabrica 1 material (gameState.materiais) e avisa;
                 4. atualiza o painel, toca o som e faz as peças encolherem e sumirem;
                 5. esvazia as casas na grade (-1).
  Recebe:      combos = lista de casas {r, c}.
  Chamada por: f2Jogada().
*/
// Função responsável por contabilizar e remover as peças que formaram combinações
// async permite utilizar await para esperar a animação terminar
async function f2LimparCombinacoes(cena, combos) {

  // Guarda as informações da fase (cena.f2) em uma variável mais curta
  const f = cena.f2;

  // Cria um array com um contador zerado para cada tipo de resíduo
  // Exemplo: [0, 0, 0, 0] (plástico, vidro, papel e metal)
  const contagem = F2_TIPOS.map(() => 0);

  // Percorre todas as posições das peças que formaram combinações
  combos.forEach((casa) => {

    // Consulta o tipo de resíduo na matriz f.grade usando a linha e a coluna
    // casa.r = linha da peça
    // casa.c = coluna da peça
    // O número encontrado é usado como índice de contagem
    // Soma 1 ao contador daquele tipo de resíduo
    contagem[f.grade[casa.r][casa.c]] += 1;
  });

  // Percorre todos os tipos de resíduos cadastrados em F2_TIPOS
  // t representa o tipo atual e i representa seu índice
  F2_TIPOS.forEach((t, i) => {

    // Pega a quantidade de peças encontradas daquele tipo
    const n = contagem[i];

    // Se não encontrou nenhuma peça desse tipo, passa para o próximo
    if (n === 0) return;

    // Diminui do estoque a quantidade de resíduos que foram coletados
    // Math.max(0, ...) impede que o estoque fique negativo
    gameState.residuos[t.chave] = Math.max(0, gameState.residuos[t.chave] - n);

    // Adiciona pontos verdes de acordo com a quantidade de peças
    // n = quantidade de peças
    // F2_PONTOS_PECA = pontos ganhos por peça
    gameState.pontosVerdes += n * F2_PONTOS_PECA;

    // Soma as peças coletadas ao progresso de fabricação daquele material
    const total = gameState.progressoMateriais[t.material] + n;

    // Calcula quantos materiais novos podem ser produzidos
    // Math.floor arredonda o resultado para baixo
    // Exemplo: se forem necessárias 3 peças e temos 7, serão produzidos 2 materiais
    const novos = Math.floor(total / F2_PECAS_POR_MATERIAL);

    // Guarda o que sobrou para continuar acumulando na próxima combinação
    // O operador % calcula o resto da divisão
    // Exemplo: 7 % 3 = 1 peça restante
    gameState.progressoMateriais[t.material] = total % F2_PECAS_POR_MATERIAL;

    // Adiciona ao estoque a quantidade de materiais novos produzidos
    gameState.materiais[t.material] += novos;

    // Se foi produzido pelo menos um material novo...
    if (novos > 0) {

      // Exibe uma mensagem na tela informando qual material foi produzido
      // f2Material(t.material).singular pega o nome do material no singular
      // x + novos mostra a quantidade produzida
      mostrarMensagem(
        cena,
        "Novo material: " + f2Material(t.material).singular + " x" + novos + "!",
        "acerto"
      );
    }
  });

  // Atualiza o painel do jogo com os novos estoques e pontuação
  f2AtualizarPainel(cena);

  // Reproduz o som de acerto
  f2Som(cena, "acerto");

  // Cria um array com os objetos visuais das peças que serão removidas
  // Usa as posições de combos para encontrar cada peça em f.pecas
  const alvos = combos.map((casa) => f.pecas[casa.r][casa.c]);

  // Executa a animação de desaparecimento das peças
  // scaleX: diminui a largura até zero
  // scaleY: diminui a altura até zero
  // alpha: deixa as peças transparentes
  // duration: duração da animação em milissegundos (200 ms)
  // await espera a animação terminar antes de continuar
  await f2Tween(cena, {
    targets: alvos,
    scaleX: 0,
    scaleY: 0,
    alpha: 0,
    duration: 200
  });

  // Depois que a animação termina, percorre novamente as posições das combinações
  combos.forEach((casa) => {

    // Destrói o objeto visual da peça no Phaser
    f.pecas[casa.r][casa.c].destroy();

    // Coloca null na matriz visual para indicar que não existe mais um objeto naquela posição
    f.pecas[casa.r][casa.c] = null;

    // Coloca -1 na matriz lógica para indicar que aquela posição está vazia
    f.grade[casa.r][casa.c] = -1;
  });
}
/*
  f2CairEPreencher(cena)
  O que faz:   depois que peças somem: (1) usa f2Compactar para fazer as peças de cima
               caírem na grade e anima as imagens descendo até o novo lugar; (2) sorteia
               peças novas para as casas vazias do topo e as anima caindo (aparecendo com
               fade) a partir de logo acima do tabuleiro.
  Devolve:     uma promessa que se cumpre quando tudo terminou de cair.
  Chamada por: f2Jogada().
*/
async function f2CairEPreencher(cena) {
  const f = cena.f2;
  const animacoes = [];
  const resultado = f2Compactar(f.grade);

  // peças que já existiam e desceram
  resultado.quedas.forEach((q) => {
    const img = f.pecas[q.de][q.c];
    f.pecas[q.de][q.c] = null;
    f.pecas[q.para][q.c] = img;
    animacoes.push(f2Tween(cena, {
      targets: img, y: f2Pos(q.para, q.c).y, duration: 120 + 60 * (q.para - q.de), ease: "Quad.easeIn"
    }));
  });

  // peças novas nas casas vazias do topo
  resultado.vazias.forEach((v) => {
    const tipo = Math.floor(Math.random() * F2_TIPOS.length);
    f.grade[v.r][v.c] = tipo;

    const img = f2CriarPeca(cena, v.r, v.c, tipo, F2_BY - 30);
    img.setAlpha(0);
    f.pecas[v.r][v.c] = img;
    animacoes.push(f2Tween(cena, {
      targets: img, y: f2Pos(v.r, v.c).y, alpha: 1, duration: 200 + 70 * (v.r + 1), ease: "Quad.easeIn"
    }));
  });

  await Promise.all(animacoes);
}

/*
  f2Embaralhar(cena)
  O que faz:   quando não sobra nenhuma jogada, apaga todas as peças com fade, gera uma
               grade nova (f2GerarGrade) e faz as peças novas aparecerem.
  Chamada por: f2Jogada().
*/
async function f2Embaralhar(cena) {
  const f = cena.f2;
  const antigas = [];
  f.pecas.forEach((linha) => linha.forEach((img) => antigas.push(img)));

  await f2Tween(cena, { targets: antigas, alpha: 0, duration: 250 });
  antigas.forEach((img) => img.destroy());

  f.grade = f2GerarGrade();
  await f2PopularPecas(cena);
}

/*
  f2Jogada(cena, a, b)
  O que faz:   executa uma jogada completa, na ordem:
                 1. troca as duas peças (na grade e na tela);
                 2. se a troca não forma combinação, ou se faltam resíduos no estoque
                    para as peças que sumiriam, desfaz a troca (e avisa, no caso do estoque);
                 3. se forma, repete até não sobrar nada: apagar as combinações, fazer
                    as peças caírem e preencher; se a queda formou novas combinações
                    ("reação em cadeia"), elas também são resolvidas;
                 4. se ficou sem jogadas, embaralha;
                 5. salva o progresso.
               Enquanto isso, cena.f2.ocupado fica true e os toques são ignorados.
  Recebe:      a e b = as duas casas {r, c}, vizinhas.
  Chamada por: f2SoltouPonteiro().
*/
// Função executada quando o jogador tenta trocar duas peças
// cena = cena atual do Phaser
// a e b = posições das duas peças que o jogador quer trocar
async function f2Jogada(cena, a, b) {

  // Guarda as informações da Fase 2 em uma variável mais curta
  const f = cena.f2;

  // Marca o tabuleiro como ocupado
  // Isso impede que o jogador faça outra troca enquanto a jogada atual está acontecendo
  f.ocupado = true;

  // try permite executar o código e garante que o finally será executado no final
  try {

    // Troca as posições das duas peças na matriz lógica (f.grade)
    f2TrocarNaGrade(f.grade, a, b);

    // Executa a animação visual da troca
    // await espera a animação terminar antes de continuar
    await f2AnimarTroca(cena, a, b);

    // Verifica se a troca formou alguma combinação de 3 ou mais peças iguais
    // Retorna as posições das peças que formaram combinações
    const combos = f2AcharCombinacoes(f.grade);

    // Verifica se existem resíduos suficientes no estoque para remover as peças combinadas
    // Se houver combinações, verifica a quantidade de resíduos disponível
    // Se não houver combinações, guarda null em faltando
    const faltando = (combos.length > 0)
      ? f2FaltaResiduo(combos, f.grade)
      : null;

    // Verifica se a jogada não formou nenhuma combinação OU se faltam resíduos no estoque
    if (combos.length === 0 || faltando) {

      // Desfaz a troca na matriz lógica, voltando as peças às posições originais
      f2TrocarNaGrade(f.grade, a, b);

      // Executa a animação para mostrar as peças voltando às posições originais
      await f2AnimarTroca(cena, a, b);

      // Se faltam resíduos para realizar a combinação...
      if (faltando) {

        // Exibe uma mensagem informando qual resíduo está faltando
        // faltando.nome contém o nome do resíduo
        mostrarMensagem(
          cena,
          "Faltam resíduos de " + faltando.nome + "! Volte à Fase 1 e junte mais.",
          "erro"
        );
      }

      // Encerra esta jogada e sai da função
      // O finally ainda será executado!
      return;
    }

    // Cria uma variável chamada rodada que começa recebendo as combinações encontradas
    let rodada = combos;

    // Enquanto existirem combinações para remover...
    while (rodada.length > 0) {

      // Remove as peças da combinação atual
      // Atualiza os resíduos, os pontos e os materiais
      await f2LimparCombinacoes(cena, rodada);

      // Faz as peças restantes caírem e cria novas peças nos espaços vazios
      await f2CairEPreencher(cena);

      // Verifica novamente se a queda das peças formou novas combinações
      // O resultado será usado na próxima repetição do while
      rodada = f2AcharCombinacoes(f.grade);
    }

    // Verifica se ainda existe pelo menos uma troca possível no tabuleiro
    if (!f2ExisteJogada(f.grade)) {

      // Se não houver jogadas possíveis, exibe uma mensagem
      mostrarMensagem(cena, "Sem jogadas! Embaralhando...", "acerto");

      // Embaralha as peças para criar novas possibilidades de combinação
      await f2Embaralhar(cena);
    }

    // Salva o estado atual do jogo (pontuação, resíduos, materiais etc.)
    salvar();

  } finally {

    // Libera o tabuleiro para receber novas jogadas
    // O finally é executado mesmo se ocorrer um erro ou se houver um return dentro do try
    f.ocupado = false;
  }
}

/*
  f2SoltouPonteiro(cena, ponteiro)
  O que faz:   interpreta o gesto do jogador quando o dedo/mouse é solto:
               - ARRASTOU (mais de 24 pixels): troca a peça de onde começou com a vizinha
                 na direção do arraste (horizontal ou vertical, a que for maior);
               - TOCOU: se não há peça selecionada, seleciona; se há, e a tocada é vizinha
                 da selecionada, troca as duas; se não é vizinha, passa a selecionar a nova
                 (ou desmarca, se tocou na mesma).
  Chamada por: o evento pointerup, dentro de criarFase2().
*/
function f2SoltouPonteiro(cena, ponteiro) {
  const f = cena.f2;
  if (f.ocupado || !f.inicio) return;

  const ini = f.inicio;
  f.inicio = null;

  const dx = ponteiro.x - ini.x;
  const dy = ponteiro.y - ini.y;

  if (Math.hypot(dx, dy) > 24) {                         // arraste
    const alvo = (Math.abs(dx) > Math.abs(dy))
      ? { r: ini.cel.r, c: ini.cel.c + (dx > 0 ? 1 : -1) }
      : { r: ini.cel.r + (dy > 0 ? 1 : -1), c: ini.cel.c };

    f2Desselecionar(cena);
    if (alvo.r >= 0 && alvo.r < F2_LINS && alvo.c >= 0 && alvo.c < F2_COLS) {
      f2Jogada(cena, ini.cel, alvo);
    }
    return;
  }

  // toque
  const s = f.selecionada;
  if (!s) {
    f.selecionada = ini.cel;
    f2Marcar(cena);
  } else if (s.r === ini.cel.r && s.c === ini.cel.c) {
    f2Desselecionar(cena);
  } else if (Math.abs(s.r - ini.cel.r) + Math.abs(s.c - ini.cel.c) === 1) {
    f2Desselecionar(cena);
    f2Jogada(cena, s, ini.cel);
  } else {
    f.selecionada = ini.cel;
    f2Marcar(cena);
  }
}


// =====================================================================
//  A CENA DA FASE 2
// =====================================================================

/*
  criarFase2()
  O que faz:   monta a Fase 2. Roda sempre que a cena começa. Em ordem:
                 1. garante que gameState tem os campos novos (materiais e progresso)
                 2. (teste) sobe o estoque, se F2_DEBUG_RESIDUOS > 0
                 3. desenha cenário, tabuleiro, painel de cima, cartões e dicas
                 4. cria as peças da grade e atualiza os números
                 5. cria os botões "Fase 1" e "Construir"
                 6. liga os eventos de toque (pointerdown e pointerup)
               Tudo o que é próprio desta fase fica no objeto this.f2.
  Chamada por: o Phaser (config.scene.create da Fase2).
*/
function criarFase2() {
  // 1. campos novos do save (protege quem ainda não atualizou o state.js)
  if (!gameState.materiais) {
    gameState.materiais = { vigas: 0, barras: 0, tijolos: 0, cimento: 0 };
  }
  if (!gameState.progressoMateriais) {
    gameState.progressoMateriais = { vigas: 0, barras: 0, tijolos: 0, cimento: 0 };
  }

  // 2. modo de teste
  if (F2_DEBUG_RESIDUOS > 0) {
    F2_TIPOS.forEach((t) => {
      gameState.residuos[t.chave] = Math.max(gameState.residuos[t.chave], F2_DEBUG_RESIDUOS);
    });
  }

  // 3. fundo e estruturas
  this.cameras.main.setBackgroundColor("#bfe6f5");
  if (typeof criarCenario === "function") {
    criarCenario(this);
  }

  this.f2 = {
    grade: f2GerarGrade(),
    pecas: [],
    ocupado: false,
    selecionada: null,
    inicio: null,
    txtResiduos: {},
    cartoes: {}
  };
  this.timerMsg = null;

  f2DesenharTabuleiro(this);
  this.f2.marca = this.add.graphics().setDepth(4);
  f2CriarPainelSuperior(this);
  f2CriarCartoes(this);

  this.add.text(270, 826, F2_PECAS_POR_MATERIAL + " resíduos iguais = 1 material de construção",
    estilo(15, "#5d4037", "bold")).setOrigin(0.5).setDepth(6);

  // balão de mensagens (os mesmos nomes da Fase 1, para reaproveitar mostrarMensagem)
  this.balaoFundo = this.add.graphics().setDepth(15).setVisible(false);
  this.txtMsg = this.add.text(270, 170, "",
    estilo(22, "#ffffff", "bold", { align: "center", wordWrap: { width: 410 } }))
    .setOrigin(0.5)
    .setDepth(16)
    .setVisible(false);

  // 4. peças
  f2PopularPecas(this);
  f2AtualizarPainel(this);

  // 5. botões
  criarBotao(this, 140, 890, "← Fase 1", 0x1565c0, () => this.scene.start("Fase1"), 200);
  criarBotao(this, 400, 890, "Construir ➜", 0x43a047, () => this.scene.start("Fase3"), 200);;

  // 6. eventos de toque
  this.input.on("pointerdown", (ponteiro) => {
    if (this.f2.ocupado) return;
    const cel = f2CelulaEm(ponteiro.x, ponteiro.y);
    this.f2.inicio = cel ? { cel: cel, x: ponteiro.x, y: ponteiro.y } : null;
  });
  this.input.on("pointerup", (ponteiro) => f2SoltouPonteiro(this, ponteiro));

  // mensagem de abertura
  const total = F2_TIPOS.reduce((soma, t) => soma + gameState.residuos[t.chave], 0);
  if (total < 3) {
    mostrarMensagem(this, "Sem resíduos! Volte à Fase 1 e colete mais.", "erro");
  } else {
    mostrarMensagem(this, "Troque duas peças vizinhas para juntar 3 iguais!", "acerto");
  }

    criarAtalhos(this);
}