// =====================================================================
//  CICLO VERDE - FASE 3 (construindo a casa)
//  Você usa os materiais fabricados na Fase 2 para construir as partes da casa.
// =====================================================================

const F3_DEBUG_MATERIAIS = 0;      // para TESTAR: se maior que 0, o estoque de cada material sobe até esse valor
const F3_CASA_X = 200;           // centro da casa (horizontal)
const F3_CASA_BASE = 560;        // y do "chão" da casa, onde as paredes encostam na grama

const F3_ALPHA_FANTASMA = 0.18;    // transparência de uma parte ainda não construída
const F3_CASA_TAM = 400;           // tamanho, na tela, da imagem inteira da casa (ela é quadrada)
const F3_CASA_ORIGEM_Y = 0.88;     // a casa termina a 88% da altura da imagem; abaixo é só fundo vazio
// A estrutura da casa, NA ORDEM em que é construída (uma parte só libera a seguinte).
//   chave  -> nome interno, igual ao usado em gameState.casa
//   nome   -> texto que aparece nos cartões
//   custo  -> materiais gastos para construir
//   pontos -> pontos verdes necessários para desbloquear (0 = já começa liberada)
//   imagem -> como a casa fica quando ESTA parte é a última construída (assets/<imagem>.png)
const F3_ESTRUTURA = [
  { chave: "paredes", nome: "PAREDES",       imagem: "casa-1", custo: { tijolos: 3, cimento: 2 }, pontos: 0 },
  { chave: "janelas", nome: "JANELAS",       imagem: "casa-2", custo: { vigas: 2, cimento: 1 },   pontos: 0 },
  { chave: "telhado", nome: "TELHADO",       imagem: "casa-3", custo: { vigas: 3, barras: 1 },    pontos: 0 },
  { chave: "solar",   nome: "ENERGIA SOLAR", imagem: "casa-4", custo: { barras: 2, cimento: 1 },  pontos: 500 }
];

/*
  f3DesenharTerreno(cena)
  O que faz:   desenha a colina de grama onde a casa fica, por cima da cidade do
               cenário, e um caminho de pedrinhas saindo da porta.
  Chamada por: criarFase3().
*/
function f3DesenharTerreno(cena) {
  const g = cena.add.graphics().setDepth(-4);

  g.fillStyle(0x5aa95a, 1);
  g.fillEllipse(270, 720, 920, 380);              // borda mais escura da colina
  g.fillStyle(0x7cc576, 1);
  g.fillEllipse(270, 726, 900, 360);              // a colina

  // caminho de pedrinhas: começa onde vai ficar a porta e desce
  g.fillStyle(0xd7ccc8, 1);
  [[F3_CASA_X + 45, F3_CASA_BASE + 14, 34],
   [F3_CASA_X + 52, F3_CASA_BASE + 36, 38],
   [F3_CASA_X + 62, F3_CASA_BASE + 60, 42]].forEach(([x, y, w]) => {
    g.fillEllipse(x, y, w, w * 0.45);
  });
}



/*
  f3CriarImagemCasa(cena, chave)
  O que faz:   coloca uma imagem da casa na tela, no lugar e no tamanho certos. A âncora
               fica no pé da casa (não no pé da imagem, que tem uma margem vazia embaixo),
               para a casa encostar exatamente em F3_CASA_BASE.
  Recebe:      chave = o nome da imagem ("casa-1" a "casa-4").
  Devolve:     a imagem criada.
  Chamada por: f3DesenharCasa().
*/
function f3CriarImagemCasa(cena, chave) {
  const img = cena.add.image(F3_CASA_X, F3_CASA_BASE, chave).setDepth(2);
  img.setOrigin(0.5, F3_CASA_ORIGEM_Y);
  img.setScale(F3_CASA_TAM / img.width);
  return img;
}

/*
  f3DesenharCasa(cena)
  O que faz:   desenha a casa com imagens, em duas camadas:
                 1. o "fantasma": a casa completa (a imagem da última parte do catálogo),
                    bem transparente, mostrando o objetivo;
                 2. por cima, sólida, a imagem da última parte já construída
                    (se nada foi construído, só o fantasma aparece).
               Se a casa já tinha sido desenhada, apaga as imagens antigas primeiro.
  Chamada por: criarFase3() e f3Construir().
*/
function f3DesenharCasa(cena) {
  const f = cena.f3;
  if (f.fantasma) f.fantasma.destroy();
  if (f.casa) f.casa.destroy();
  f.casa = null;

  const completa = F3_ESTRUTURA[F3_ESTRUTURA.length - 1];
  f.fantasma = f3CriarImagemCasa(cena, completa.imagem).setAlpha(F3_ALPHA_FANTASMA);

  const construidas = F3_ESTRUTURA.filter((parte) => gameState.casa[parte.chave]);
  if (construidas.length > 0) {
    const ultima = construidas[construidas.length - 1];
    f.casa = f3CriarImagemCasa(cena, ultima.imagem);
  }
}

/*
  f3CriarPainelSuperior(cena)
  O que faz:   monta o painel de cima: quatro pílulas com o ESTOQUE de cada material
               (ícone, nome e quantidade) e, na segunda linha, os pontos verdes e as
               moedas. Guarda os textos que mudam em cena.f3.
  Chamada por: criarFase3().
*/
function f3CriarPainelSuperior(cena) {
  const coresFundo = { vigas: 0xffe0b2, barras: 0xe0e6ea, tijolos: 0xffd6c9, cimento: 0xeeeeee };

  F2_MATERIAIS.forEach((m, i) => {
    const x = 10 + i * 132;
    desenharPainel(cena, x, 10, 125, 62, coresFundo[m.chave]);
    f2DesenharIconeMaterial(cena, m.chave, x + 33, 38);
    cena.add.text(x + 64, 24, m.nome, estilo(12, "#37474f", "bold")).setOrigin(0, 0.5).setDepth(6);
    cena.f3.txtMateriais[m.chave] =
      cena.add.text(x + 64, 49, "", estilo(26, "#1b3a2a", "bold")).setOrigin(0, 0.5).setDepth(6);
  });

  desenharPainel(cena, 10, 80, 150, 44, 0xdcedc8);
  desenharFolha(cena, 36, 102, 26);
  cena.f3.txtPontos = cena.add.text(58, 102, "", estilo(24, "#1b3a2a", "bold")).setOrigin(0, 0.5).setDepth(6);

  desenharPainel(cena, 170, 80, 125, 44, 0xfff3e0);
  desenharMoeda(cena, 196, 102, 14);
  cena.f3.txtMoedas = cena.add.text(218, 102, "", estilo(24, "#e65100", "bold")).setOrigin(0, 0.5).setDepth(6);
}

/*
  f3AtualizarPainel(cena)
  O que faz:   reescreve os números do painel de cima: o estoque de cada material,
               os pontos verdes e as moedas.
  Chamada por: criarFase3() (e, no Passo 12, depois de cada construção).
*/
function f3AtualizarPainel(cena) {
  F2_MATERIAIS.forEach((m) => {
    cena.f3.txtMateriais[m.chave].setText(String(gameState.materiais[m.chave]));
  });
  cena.f3.txtPontos.setText(String(gameState.pontosVerdes));
  cena.f3.txtMoedas.setText(String(gameState.moedas));
   
}

/*
  f3CriarCartoes(cena)
  O que faz:   monta a área "ESCOLHA O QUE CONSTRUIR" embaixo da casa: um painel de
               madeira e um cartão para cada parte do catálogo F3_ESTRUTURA, com o nome
               e o custo (o ícone de cada material e a quantidade). Guarda a posição de
               cada cartão em cena.f3.cartoes, para o botão do Passo 12.
  Chamada por: criarFase3().
*/
function f3CriarCartoes(cena) {
  desenharPainel(cena, 6, 596, 528, 254, 0xc8955c);           // painel de madeira
  cena.add.text(270, 618, "ESCOLHA O QUE CONSTRUIR",
    estilo(20, "#ffffff", "bold", { stroke: "#7b5230", strokeThickness: 4 }))
    .setOrigin(0.5).setDepth(6);

  F3_ESTRUTURA.forEach((parte, i) => {
    const x = 14 + i * 130, y = 640, w = 122, h = 200;
    desenharPainel(cena, x, y, w, h, 0xfff8e1);               // o cartão
    cena.add.text(x + w / 2, y + 22, parte.nome, estilo(14, "#5d4037", "bold"))
      .setOrigin(0.5).setDepth(6);

    // custo: um ícone para cada material, lado a lado, com a quantidade embaixo
    const itens = Object.entries(parte.custo);              // ex.: [["tijolos", 3], ["cimento", 2]]
    const fatia = w / itens.length;                         // largura reservada para cada material
    itens.forEach(([material, qtd], k) => {
      const cx = x + fatia * (k + 0.5);                     // centro da fatia k
      f2DesenharIconeMaterial(cena, material, cx, y + 72);
      cena.add.text(cx, y + 120, "x" + qtd, estilo(18, "#5d4037", "bold"))
        .setOrigin(0.5).setDepth(6);
    });

    cena.f3.cartoes[parte.chave] = { x: x, y: y, w: w, h: h };
  });
}

/*
  f3Situacao(parte)
  O que faz:   descobre em que situação uma parte da casa está, conferindo as regras
               nesta ordem: já construída? a parte anterior já foi feita? tem pontos
               verdes suficientes? tem os materiais?
  Recebe:      parte = um item do catálogo F3_ESTRUTURA.
  Devolve:     "construida", "espera", "pontos", "materiais" ou "pode".
  Chamada por: f3AtualizarCartoes().
*/
function f3Situacao(parte) {
  if (gameState.casa[parte.chave]) return "construida";

  const i = F3_ESTRUTURA.indexOf(parte);                    // posição da parte no catálogo
  if (i > 0 && !gameState.casa[F3_ESTRUTURA[i - 1].chave]) return "espera";

  if (gameState.pontosVerdes < parte.pontos) return "pontos";

  const faltaMaterial = Object.entries(parte.custo)
    .some(([material, qtd]) => gameState.materiais[material] < qtd);
  if (faltaMaterial) return "materiais";

  return "pode";
}

/*
  f3Construir(cena, parte)
  O que faz:   constrói uma parte da casa: confere de novo se é permitido, gasta os
               materiais, marca a parte como construída e salva. Depois redesenha a casa,
               atualiza o painel e os cartões, e faz a parte nova "cair" no lugar com
               som e um texto comemorativo.
  Recebe:      parte = um item do catálogo F3_ESTRUTURA.
  Chamada por: o clique no botão CONSTRUIR, criado em f3AtualizarCartoes().
*/
function f3Construir(cena, parte) {
  if (f3Situacao(parte) !== "pode") return;              // segurança: confere de novo

  // 1. paga: tira do estoque cada material do custo
  Object.entries(parte.custo).forEach(([material, qtd]) => {
    gameState.materiais[material] -= qtd;
  });

  // 2. constrói e salva
  gameState.casa[parte.chave] = true;
  salvar();

  // 3. atualiza a tela
  f3DesenharCasa(cena);
  f3AtualizarPainel(cena);
  f3AtualizarCartoes(cena);

    // 4. comemora: a casa nova "brota" do chão, com um tremidinho de obra
  const img = cena.f3.casa;
  const escala = img.scale;
  img.setScale(escala * 0.9);
  cena.tweens.add({ targets: img, scale: escala, duration: 500, ease: "Back.easeOut" });
  cena.cameras.main.shake(150, 0.004);
  tocarSom(cena, "vitoria");
  mostrarPontos(cena, F3_CASA_X, 300, parte.nome + "!", "#2e7d32");
}

/*
  f3AtualizarCartoes(cena)
  O que faz:   desenha, na parte de baixo de cada cartão, o que corresponde à situação
               da parte: o botão CONSTRUIR (verde se dá para construir, cinza se faltam
               materiais), um aviso de bloqueio ou o selo de construída. Antes, apaga o
               que havia ali, para poder ser chamada de novo depois de cada construção.
  Chamada por: criarFase3().
*/
function f3AtualizarCartoes(cena) {
  F3_ESTRUTURA.forEach((parte, i) => {
    const c = cena.f3.cartoes[parte.chave];
    (c.status || []).forEach((obj) => obj.destroy());       // apaga o que havia antes
    c.status = [];

    const cx = c.x + c.w / 2, cy = c.y + 168;              // centro da área de baixo do cartão
    const situacao = f3Situacao(parte);

    if (situacao === "pode" || situacao === "materiais") {
      const cor = (situacao === "pode") ? 0x43a047 : 0xbdbdbd;
      const g = cena.add.graphics().setDepth(6);
      g.fillStyle(0x000000, 0.2);
      g.fillRoundedRect(cx - 50, cy - 13, 100, 32, 16);   // sombra
      g.fillStyle(cor, 1);
      g.fillRoundedRect(cx - 50, cy - 16, 100, 32, 16);   // botão
      const t = cena.add.text(cx, cy, "CONSTRUIR", estilo(14, "#ffffff", "bold"))
        .setOrigin(0.5).setDepth(7);
      c.status.push(g, t);

      if (situacao === "pode") {                          // só o botão verde recebe clique
        const zona = cena.add.zone(cx, cy, 100, 32).setInteractive({ useHandCursor: true }).setDepth(8);
        zona.on("pointerdown", () => f3Construir(cena, parte));
        c.status.push(zona);
      }
    } else {
      let texto, cor = "#8d6e63";
      if (situacao === "construida") {
        texto = "✔ CONSTRUÍDO";
        cor = "#2e7d32";
      } else if (situacao === "espera") {
        texto = "Construa antes:\n" + F3_ESTRUTURA[i - 1].nome;
      } else {
        texto = "🔒 " + parte.pontos + " pontos";
      }
      const t = cena.add.text(cx, cy, texto, estilo(13, cor, "bold", { align: "center" }))
        .setOrigin(0.5).setDepth(6);
      c.status.push(t);
    }
  });
}


/*
  precarregarFase3()
  O que faz: carrega imagens da Fase 3.
  Chamada por: o Phaser, antes de criarFase3().
*/
function precarregarFase3() {
  F3_ESTRUTURA.forEach((parte) => {
    this.load.image(parte.imagem, "assets/" + parte.imagem + ".png");
  });
}

/*
  criarFase3()
  O que faz:   monta a tela da Fase 3. Por enquanto: fundo, título e o botão de voltar.
  Chamada por: o Phaser, quando a cena começa.
*/
function criarFase3() {
  // garante que o save tem o estoque de materiais (protege quem pulou a Fase 2)
  if (!gameState.materiais) {
    gameState.materiais = { vigas: 0, barras: 0, tijolos: 0, cimento: 0 };
  }
    if (!gameState.casa) {
    gameState.casa = { paredes: false, janelas: false, telhado: false, solar: false };
  }

  // modo de teste: sobe o estoque de cada material
  if (F3_DEBUG_MATERIAIS > 0) {
    Object.keys(gameState.materiais).forEach((m) => {
      gameState.materiais[m] = Math.max(gameState.materiais[m], F3_DEBUG_MATERIAIS);
    });
  }

  this.cameras.main.setBackgroundColor("#bfe6f5");
  if (typeof criarCenario === "function") {
    criarCenario(this);
  }
    f3DesenharTerreno(this);
    this.f3 = { txtMateriais: {}, cartoes: {} };   // tudo o que é próprio da Fase 3 fica aqui
  f3DesenharCasa(this);
  f3CriarPainelSuperior(this);
  f3AtualizarPainel(this);
  f3CriarCartoes(this);
  f3AtualizarCartoes(this);

  this.add.text(270, 165, "Construa sua casa", estilo(24, "#37474f", "bold")).setOrigin(0.5).setDepth(6);

  criarBotao(this, 140, 890, "← Fase 2", 0x1565c0, () => this.scene.start("Fase2"), 200);
  criarAtalhos(this);
}
