// =====================================================================
//  CICLO VERDE - FASE 1 (lixeiras)
//  O lixo cai do céu e você arrasta cada item para a lixeira certa.
//  Este arquivo é carregado ANTES do main.js (veja o index.html).
//  Organização: constantes -> dados -> funções -> cena
// =====================================================================


// ---------------------------------------------------------------------
//  CONSTANTES
//  Números que controlam a dificuldade e a economia da Fase 1.
//  Para balancear o jogo, mude os valores AQUI e não no meio da lógica.
// ---------------------------------------------------------------------
const MAX_ERROS = 5;            // erros permitidos até a pilha de lixo vencer
const TEMPO_RODADA = 90;        // duração da rodada, em segundos
const META_BASE = 300;          // meta da primeira rodada
const META_PASSO = 50;          // quanto a meta sobe a cada vitória
const META_TETO = 600;          // a meta nunca passa disso
const PONTOS_ACERTO = 10;       // pontos verdes por acerto
const MOEDAS_ACERTO = 1;        // moedas por acerto
const BONUS_VITORIA = 20;       // moedas extras ao vencer a rodada
// Dificuldade progressiva: ao longo da rodada o jogo vai do valor "inicial" ao "máximo"
const VEL_INICIAL = 80;         // velocidade de queda no começo (pixels por segundo)
const VEL_MAX = 200;            // velocidade de queda no final
const INTERVALO_INICIAL = 1800; // tempo entre um item e o próximo no começo (milissegundos)
const INTERVALO_MIN = 800;      // tempo entre itens no final
const VEL_POR_NIVEL = 0.15;     // cada vitória deixa a queda 15% mais rápida
const NIVEL_MAX_VEL = 12;        // a partir desse nível, a velocidade para de subir

const PILHA_X = 380;                     // centro da pilha (horizontal)
const PILHA_Y = 865;                     // base da pilha (escondida atrás das lixeiras)
const PILHA_LARG_MAX = 320;              // largura máxima da imagem, em pixels
const PILHA_IMAGENS = ["pilha-1", "pilha-2", "pilha-3"];   // do menor para o maior
const PILHA_ALTURAS = [200, 290, 380];   // altura de cada estágio, em pixels


// ---------------------------------------------------------------------
//  DADOS
// ---------------------------------------------------------------------

// As 4 lixeiras.
//   nome  -> texto que aparece na tela
//   chave -> nome interno, igual ao usado em gameState.residuos
//   cor   -> cor da lixeira (hexadecimal)
const TIPOS = [
  { nome: "PLÁSTICO", chave: "plastico", cor: 0xe53935 },
  { nome: "VIDRO",    chave: "vidro",    cor: 0x43a047 },
  { nome: "PAPEL",    chave: "papel",    cor: 0x1e88e5 },
  { nome: "METAL",    chave: "metal",    cor: 0xfdd835 }
];

// O catálogo de itens que podem cair (as "receitas"; não são os itens da tela).
//   chave   -> apelido da imagem (= nome do arquivo em assets/, sem o .png)
//   lixeira -> em qual lixeira o item deve ser jogado
const ITENS = [
  { chave: "garrafa-pet",     lixeira: "PLÁSTICO", dica: "Plástico vai na vermelha. Garrafas PET podem virar tecido!" },
  { chave: "cacos-vidro",     lixeira: "VIDRO",    dica: "Vidro vai na verde e pode ser reciclado infinitas vezes!" },
  { chave: "papel-amassado",  lixeira: "PAPEL",    dica: "Papel vai na azul. Reciclar papel poupa árvores!" },
  { chave: "papelao",         lixeira: "PAPEL",    dica: "Papelão também é papel: lixeira azul!" },
  { chave: "lata",            lixeira: "METAL",    dica: "Latas de alumínio podem ser recicladas várias vezes!" },
  { chave: "lata-conserva",   lixeira: "METAL",    dica: "Lata de conserva é metal: lixeira amarela!" }
];


// =====================================================================
//  FUNÇÕES DA FASE 1
// =====================================================================

/*
  precarregar()
  O que faz:   pede ao Phaser para carregar todas as imagens do catálogo ITENS
               (assets/<chave>.png) antes de o jogo começar.
  Chamada por: o Phaser, automaticamente, uma única vez (config.scene.preload).
*/
function precarregar() {
  ITENS.forEach((item) => {
    this.load.image(item.chave, "assets/" + item.chave + ".png");
  }); // pré carregar imagens dos objetos
  PILHA_IMAGENS.forEach((chave) => {
    this.load.image(chave, "assets/" + chave + ".png");
  });
}

/*
  desenharLixeira(cena, x, y, cor, nome)
  O que faz:   desenha uma lixeira na tela: corpo em trapézio colorido, aro claro
               em cima, símbolo de reciclagem e o nome embaixo.
  Recebe:      cena = a cena do jogo; x, y = centro da lixeira;
               cor = cor do corpo; nome = texto exibido.
  Chamada por: criar(), uma vez para cada tipo de lixeira.
*/
function desenharLixeira(cena, x, y, cor, nome) {
  const g = cena.add.graphics();

  g.fillStyle(cor, 1);
  g.fillPoints([
    { x: x - 60, y: y - 65 },
    { x: x + 60, y: y - 65 },
    { x: x + 50, y: y + 65 },
    { x: x - 50, y: y + 65 }
  ], true);

  g.fillStyle(0xffffff, 0.3);
  g.fillRoundedRect(x - 66, y - 78, 132, 18, 9);

  cena.add.text(x, y - 15, "♻", estilo(44, "#ffffff")).setOrigin(0.5);
  cena.add.text(x, y + 35, nome, estilo(18, "#ffffff", "bold")).setOrigin(0.5);
}

/*
  desenharRelogio(cena, cx, cy, r)
  O que faz:   desenha o ícone do cronômetro: círculo azul, mostrador branco,
               dois ponteiros e um botãozinho em cima.
  Recebe:      cx, cy = centro; r = raio em pixels.
  Chamada por: criarPainelSuperior().
*/
function desenharRelogio(cena, cx, cy, r) {
  const g = cena.add.graphics().setDepth(6);

  g.fillStyle(0x1565c0, 1);
  g.fillRoundedRect(cx - r * 0.25, cy - r - 6, r * 0.5, 7, 2);   // botão de cima
  g.fillStyle(0x1e88e5, 1);
  g.fillCircle(cx, cy, r);                                        // corpo
  g.fillStyle(0xffffff, 1);
  g.fillCircle(cx, cy, r * 0.76);                                 // mostrador

  g.lineStyle(3, 0x1565c0, 1);
  g.lineBetween(cx, cy, cx, cy - r * 0.5);                        // ponteiro grande
  g.lineBetween(cx, cy, cx + r * 0.34, cy + r * 0.14);            // ponteiro pequeno
}

/*
  criarPainelSuperior(cena)
  O que faz:   monta o painel de cima com quatro "pílulas": PONTOS (folha), TEMPO
               (cronômetro), META (estrela) e as MOEDAS (moeda). Cada pílula tem um
               painel, um ícone desenhado por código e os textos. Guarda em cena os
               três textos que mudam durante o jogo: txtPontos, txtTempo e txtMoedas
               (o valor da META é fixo e nunca muda).
  Chamada por: criar(), uma vez por rodada.
*/
function criarPainelSuperior(cena) {
  // ---- PONTOS ----
  desenharPainel(cena, 10, 10, 175, 62, 0xdcedc8);
  desenharFolha(cena, 42, 41, 34);
  cena.add.text(68, 24, "PONTOS", estilo(13, "#33691e", "bold")).setOrigin(0, 0.5).setDepth(6);
  cena.txtPontos = cena.add.text(68, 48, "", estilo(28, "#1b3a2a", "bold")).setOrigin(0, 0.5).setDepth(6);

  // ---- TEMPO ----
  desenharPainel(cena, 195, 10, 150, 62, 0xbbdefb);
  desenharRelogio(cena, 225, 43, 15);
  cena.add.text(250, 24, "TEMPO", estilo(13, "#0d47a1", "bold")).setOrigin(0, 0.5).setDepth(6);
  cena.txtTempo = cena.add.text(250, 48, "", estilo(28, "#1b3a2a", "bold")).setOrigin(0, 0.5).setDepth(6);

  // ---- META (valor fixo) ----
  desenharPainel(cena, 355, 10, 175, 62, 0xfff9c4);
  desenharEstrela(cena, 386, 43, 17);
  cena.add.text(412, 24, "META", estilo(13, "#f57f17", "bold")).setOrigin(0, 0.5).setDepth(6);
  cena.add.text(412, 48, String(cena.meta), estilo(28, "#1b3a2a", "bold")).setOrigin(0, 0.5).setDepth(6);

  // ---- MOEDAS (segunda linha) ----
  desenharPainel(cena, 10, 80, 125, 44, 0xfff3e0);
  desenharMoeda(cena, 36, 102, 14);
  cena.txtMoedas = cena.add.text(58, 102, "", estilo(24, "#e65100", "bold")).setOrigin(0, 0.5).setDepth(6);
}
/*
  metaAtual()
  O que faz:   calcula a meta de pontos da rodada a partir do nível do jogador:
               META_BASE + META_PASSO * nível, limitada a META_TETO.
  Devolve:     a meta em pontos.
  Chamada por: criar(), uma vez por rodada.
*/
function metaAtual() {
  return Math.min(META_BASE + META_PASSO * gameState.nivelFase1, META_TETO);
}

/*
  progressoRodada(cena)
  O que faz:   devolve quão avançada está a rodada, de 0 (começo) a 1 (fim),
               a partir do tempo que já passou.
  Chamada por: velocidadeAtual() e intervaloAtual().
*/
function progressoRodada(cena) {
  return (TEMPO_RODADA - cena.tempo) / TEMPO_RODADA;
}
/*
  fatorNivel()
  O que faz:   calcula o quanto o nível do jogador acelera o jogo: 1 no nível 0,
               e +VEL_POR_NIVEL a cada vitória, até NIVEL_MAX_VEL.
               Exemplo com 0.15: nível 0 = 1.0; nível 2 = 1.3; nível 6 = 1.9.
  Devolve:     o multiplicador de velocidade.
  Chamada por: velocidadeAtual() e intervaloAtual().
*/
function fatorNivel() {
  return 1 + VEL_POR_NIVEL * Math.min(gameState.nivelFase1, NIVEL_MAX_VEL);
}
/*
  velocidadeAtual(cena)
  O que faz:   calcula a velocidade de queda "do momento", fazendo uma interpolação
               linear entre VEL_INICIAL e VEL_MAX conforme a rodada avança:
               valor = inicial + (final - inicial) * progresso
  Devolve:     velocidade em pixels por segundo.
  Chamada por: criarItem(), na hora em que cada item nasce.
*/
function velocidadeAtual(cena) {
    return (VEL_INICIAL + (VEL_MAX - VEL_INICIAL) * progressoRodada(cena)) * fatorNivel();
}

/*
  intervaloAtual(cena)
  O que faz:   calcula o tempo de espera até o próximo item, diminuindo de
               INTERVALO_INICIAL até INTERVALO_MIN conforme a rodada avança
               (mesma interpolação da velocidade).
  Devolve:     intervalo em milissegundos.
  Chamada por: agendarProximo().
*/
function intervaloAtual(cena) {
       return (INTERVALO_INICIAL - (INTERVALO_INICIAL - INTERVALO_MIN) * progressoRodada(cena)) / fatorNivel();
}

/*
  criarItem(cena)
  O que faz:   cria UM item de lixo no topo da tela e o coloca na lista cena.itens.
               Sorteia o tipo no catálogo ITENS, escolhe uma coluna aleatória,
               ajusta a imagem para ~90 pixels e pendura nela os próprios dados:
                 - lixeiraCorreta: para onde ele deve ir
                 - velocidade:     a velocidade do momento, com variação de 85% a 115%
                 - segurado:       se o jogador está arrastando esse item agora
               Também torna o item tocável e arrastável.
  Chamada por: criar() (primeiro item) e agendarProximo() (os seguintes).
*/
function criarItem(cena) {
  const dados = Phaser.Utils.Array.GetRandom(ITENS); // objetos aleatórios
  const x = Phaser.Math.Between(50, 450);

  const item = cena.add.image(x, -40, dados.chave);
  item.setScale(90 / Math.max(item.width, item.height));

  // cada item carrega os próprios dados
  item.lixeiraCorreta = dados.lixeira;
    item.dica = dados.dica;
  item.velocidade = velocidadeAtual(cena) * Phaser.Math.FloatBetween(0.85, 1.15);
  item.segurado = false;

  item.setInteractive();
  cena.input.setDraggable(item);

  cena.itens.push(item);
}

/*
  agendarProximo(cena)
  O que faz:   espera intervaloAtual() milissegundos e, se a rodada não acabou,
               cria um item e agenda o seguinte. Como chama a si mesma, mantém um
               fluxo contínuo de itens, e o intervalo pode diminuir ao longo da rodada.
  Chamada por: criar(), uma vez; depois ela mesma se repete.
*/
function agendarProximo(cena) {
  cena.time.delayedCall(intervaloAtual(cena), () => {
    if (cena.acabou) return;
    criarItem(cena);
    agendarProximo(cena);
  });
}

/*
  removerItem(cena, item)
  O que faz:   tira o item da lista cena.itens e o destrói (some da tela).
  Chamada por: verificarLixeira() (acerto ou erro) e atualizar() (item que caiu no chão).
*/
function removerItem(cena, item) {
  cena.itens = cena.itens.filter((i) => i !== item);
  item.destroy();
}

/*
  formatarTempo(segundos)
  O que faz:   converte segundos em texto "min:seg". Exemplo: 90 vira "1:30"; 65 vira "1:05".
  Chamada por: atualizarHUD().
*/
function formatarTempo(segundos) {
  const min = Math.floor(segundos / 60);
  const seg = segundos % 60;
  return min + ":" + String(seg).padStart(2, "0");
}

/*
  atualizarHUD(cena)
  O que faz:   reescreve os números do painel de cima: pontos da rodada, moedas da
               rodada e tempo restante. O texto do tempo fica vermelho quando restam
               10 segundos ou menos. (Os rótulos "PONTOS", "TEMPO" e "META" e os
               ícones são fixos e foram desenhados em criarPainelSuperior.)
  Chamada por: criar(), passarSegundo() e verificarLixeira().
*/
function atualizarHUD(cena) {
  cena.txtPontos.setText(String(cena.pontosRodada));
  cena.txtMoedas.setText(String(cena.moedasRodada));
  cena.txtTempo.setText(formatarTempo(cena.tempo));
  cena.txtTempo.setColor(cena.tempo <= 10 ? "#e53935" : "#1b3a2a");
}

/*
  passarSegundo(cena)
  O que faz:   é o "tique" do relógio: diminui 1 segundo do tempo, atualiza o painel
               e, se o tempo zerou, encerra a rodada como derrota.
  Chamada por: o relógio criado em criar(), uma vez por segundo.
*/
function passarSegundo(cena) {
  if (cena.acabou) return;
  cena.tempo -= 1;
  atualizarHUD(cena);
  if (cena.tempo <= 0) {
    fimDaRodada(cena, false, "O tempo acabou!");
  }
}

/*
  mostrarPontos(cena, x, y, texto, cor)
  O que faz:   cria um texto flutuante (por exemplo "+10") que sobe 70 pixels e vai
               ficando transparente em 0,8 segundo; depois se destrói sozinho.
  Recebe:      x, y = onde o texto nasce; texto = o que escrever; cor = cor do texto.
  Chamada por: verificarLixeira(), quando o jogador acerta.
*/
function mostrarPontos(cena, x, y, texto, cor) {
  const t = cena.add.text(x, y, texto,
    estilo(30, cor, "bold", { stroke: "#ffffff", strokeThickness: 5 }))
    .setOrigin(0.5)
    .setDepth(12);

  cena.tweens.add({
    targets: t,
    y: y - 70,
    alpha: 0,
    duration: 800,
    onComplete: () => t.destroy()
  });
}

/*
  criarPilha(cena)
  O que faz:   prepara a pilha: guarda a imagem atual (começa sem nenhuma), o estágio
               atual (-1 = nenhum) e cria a etiqueta "⚠ erros/máximo" (começa vazia).
  Chamada por: criar(), uma vez por rodada.
*/
function criarPilha(cena) {
  cena.pilhaImg = null;
  cena.pilhaEstagio = -1;
  cena.pilhaEscala = 1;
  cena.pilhaTopo = PILHA_Y;                // y do topo da pilha (muda quando a imagem troca)

  cena.txtPilha = cena.add.text(PILHA_X, PILHA_Y - 40, "",
    estilo(22, "#d32f2f", "bold", { stroke: "#ffffff", strokeThickness: 5 }))
    .setOrigin(0.5)
    .setDepth(3);
}

/*
  desenharMonte(cena)
  O que faz:   mostra a imagem da pilha certa para o número de erros. Calcula o estágio
               (com 3 imagens e 5 erros: 1 erro = estágio 0; 2 e 3 = estágio 1; 4 e 5 =
               estágio 2). Se o estágio mudou, troca a imagem, ajustando o tamanho para
               respeitar a altura do estágio e a largura máxima, e a faz aparecer com um
               efeito de crescer. Se o estágio é o mesmo, só dá um "pulinho" na pilha.
               Atualiza a etiqueta "⚠ erros/máximo" acima do topo.
  Chamada por: registrarErro().
*/
function desenharMonte(cena) {
  const n = PILHA_IMAGENS.length;
  const estagio = Math.min(n - 1, Math.ceil(cena.erros / MAX_ERROS * n) - 1);

  if (estagio !== cena.pilhaEstagio) {
    // mudou de estágio: troca a imagem
    cena.pilhaEstagio = estagio;
    if (cena.pilhaImg) {
      cena.pilhaImg.destroy();
    }

    const img = cena.add.image(PILHA_X, PILHA_Y, PILHA_IMAGENS[estagio])
      .setOrigin(0.5, 1)                    // a âncora é o meio da base
      .setDepth(-2);

    const escala = Math.min(PILHA_ALTURAS[estagio] / img.height, PILHA_LARG_MAX / img.width);
    img.setScale(escala * 0.85);
    cena.tweens.add({ targets: img, scaleX: escala, scaleY: escala, duration: 350, ease: "Back.easeOut" });

    cena.pilhaImg = img;
    cena.pilhaEscala = escala;
    cena.pilhaTopo = PILHA_Y - img.height * escala;
  } else {
    // mesmo estágio: um pulinho para mostrar que algo caiu na pilha
    cena.tweens.killTweensOf(cena.pilhaImg);
    cena.pilhaImg.setScale(cena.pilhaEscala);
    cena.tweens.add({
      targets: cena.pilhaImg,
      scaleX: cena.pilhaEscala * 1.05, scaleY: cena.pilhaEscala * 1.05,
      duration: 120, yoyo: true
    });
  }

  cena.txtPilha.setText("⚠ " + cena.erros + "/" + MAX_ERROS).setPosition(PILHA_X, cena.pilhaTopo - 26);
}

/*
  adicionarNaPilha(cena, chaveItem)
  O que faz:   faz o item que você errou cair sobre a pilha (com quique), ficar um
               instante à mostra e desaparecer devagar, como se fosse absorvido por ela.
  Recebe:      chaveItem = o apelido da imagem do item errado (ex.: "garrafa-pet").
  Chamada por: registrarErro().
*/
function adicionarNaPilha(cena, chaveItem) {
  const alvoX = PILHA_X + Phaser.Math.Between(-40, 40);
  const alvoY = cena.pilhaTopo + 40;               // um pouco abaixo do topo, "dentro" da pilha

  const img = cena.add.image(alvoX, alvoY - 260, chaveItem).setDepth(-1);
  img.setScale(60 / Math.max(img.width, img.height));
  img.setAngle(Phaser.Math.Between(-60, 60));

  cena.tweens.add({
    targets: img, y: alvoY, duration: 450, ease: "Bounce.easeOut",
    onComplete: () => {
      cena.tweens.add({ targets: img, alpha: 0, duration: 400, onComplete: () => img.destroy() });
    }
  });
}

/*
  registrarErro(cena, mensagem, chaveItem)
  O que faz:   concentra tudo o que acontece em um erro: soma 1 ao contador, faz a
               montanha de lixo crescer e receber o item errado, treme a tela, mostra
               a dica e, se chegou a MAX_ERROS, encerra a rodada como derrota.
  Recebe:      mensagem = dica exibida ao jogador; chaveItem = o apelido da imagem do
               item errado (para ele cair na pilha).
  Chamada por: atualizar() (item caiu no chão) e verificarLixeira() (lixeira errada).
*/
function registrarErro(cena, mensagem, chaveItem) {
  if (cena.acabou) return;
  cena.erros += 1;
  tocarSom(cena, "erro");
  desenharMonte(cena);
  adicionarNaPilha(cena, chaveItem);
  cena.cameras.main.shake(150, 0.01);
  mostrarMensagem(cena, mensagem);

  if (cena.erros >= MAX_ERROS) {
    fimDaRodada(cena, false, "A pilha de lixo venceu...");
  }
}

/*
  mostrarResultado(cena, venceu, titulo, pontos, moedas, residuos)
  O que faz:   desenha a tela de resultado como um cartão: faixa colorida com o título
               (verde na vitória, laranja na derrota), pontos verdes e moedas da rodada,
               as imagens dos itens com a quantidade de cada resíduo, o total acumulado
               do jogador, a meta e o botão "Jogar de novo". Tudo aparece com fade-in.
  Recebe:      venceu = true/false; titulo = texto da faixa; pontos, moedas = o que o
               jogador ganhou nesta rodada; residuos = quantidade de cada resíduo.
  Chamada por: fimDaRodada().
*/
function mostrarResultado(cena, venceu, titulo, pontos, moedas, residuos) {
  const tela = [];                                   // tudo o que aparece (para o fade-in)
  const nova = (obj) => { obj.setDepth(21); tela.push(obj); return obj; };

  const PX = 50, PY = 200, PW = 440, PH = 640;       // posição e tamanho do cartão
  const corTitulo = venceu ? 0x43a047 : 0xe64a19;

  // escurece o jogo por trás
  const fundo = cena.add.rectangle(270, 480, 540, 960, 0x000000, 0.6).setDepth(20);
  tela.push(fundo);

  // desenha o cartão
  const g = nova(cena.add.graphics());
  g.fillStyle(0x000000, 0.25);
  g.fillRoundedRect(PX + 4, PY + 8, PW, PH, 28);                                  // sombra
  g.fillStyle(0xfff8e1, 1);
  g.fillRoundedRect(PX, PY, PW, PH, 28);                                          // corpo creme
  g.fillStyle(corTitulo, 1);
  g.fillRoundedRect(PX, PY, PW, 90, { tl: 28, tr: 28, bl: 0, br: 0 });           // faixa do título
  g.fillStyle(0xd7ccc8, 1);
  g.fillRect(PX + 30, 470, PW - 60, 3);                                           // divisória 1
  g.fillRect(PX + 30, 655, PW - 60, 3);                                           // divisória 2

  nova(cena.add.text(270, PY + 45, titulo, estilo(30, "#ffffff", "bold"))).setOrigin(0.5);

  // uma linha "rótulo ........ valor"
  const linha = (y, rotulo, valor) => {
    nova(cena.add.text(PX + 35, y, rotulo, estilo(24, "#5d4037"))).setOrigin(0, 0.5);
    nova(cena.add.text(PX + PW - 35, y, valor, estilo(28, "#2e7d32", "bold"))).setOrigin(1, 0.5);
  };
  linha(340, "🌿 Pontos verdes", "+" + pontos);
  linha(395, "🪙 Moedas", "+" + moedas);

  nova(cena.add.text(270, 432,
    venceu ? "inclui +" + BONUS_VITORIA + " de bônus por vencer" : "na derrota você leva metade",
    estilo(16, "#8d6e63"))).setOrigin(0.5);

  // resíduos, com as imagens dos próprios itens
  nova(cena.add.text(270, 500,
    venceu ? "Resíduos recuperados" : "Resíduos recuperados (metade)",
    estilo(22, "#5d4037", "bold"))).setOrigin(0.5);

  const icones = [
    { chave: "garrafa-pet",    qtd: residuos.plastico },
    { chave: "cacos-vidro",    qtd: residuos.vidro },
    { chave: "papel-amassado", qtd: residuos.papel },
    { chave: "lata",           qtd: residuos.metal }
  ];
  icones.forEach((ic, i) => {
    const x = PX + 55 + i * 110;
    const img = nova(cena.add.image(x, 570, ic.chave));
    img.setScale(64 / Math.max(img.width, img.height));
    nova(cena.add.text(x, 625, "x" + ic.qtd, estilo(26, "#5d4037", "bold"))).setOrigin(0.5);
  });

  // total acumulado e meta
  nova(cena.add.text(270, 685,
    "Total: " + gameState.pontosVerdes + " pontos verdes  ·  " + gameState.moedas + " moedas",
    estilo(20, "#5d4037", "bold"))).setOrigin(0.5);
  nova(cena.add.text(270, 715,
    venceu ? "Próxima meta: " + metaAtual() : "Meta desta rodada: " + cena.meta,
    estilo(18, "#8d6e63"))).setOrigin(0.5);

  // botões: "Jogar de novo" e, se você já venceu alguma vez, "Fase 2"
  if (gameState.fase1Vencida) {
    criarBotao(cena, 165, 785, "Jogar de novo", corTitulo, () => cena.scene.restart(), 200)
      .forEach((o) => tela.push(o));
    criarBotao(cena, 375, 785, "Fase 2 ➜", 0x1565c0, () => cena.scene.start("Fase2"), 200)
      .forEach((o) => tela.push(o));
  } else {
    criarBotao(cena, 270, 785, "Jogar de novo", corTitulo, () => cena.scene.restart())
      .forEach((o) => tela.push(o));
  }

  // aparece suavemente
  tela.forEach((o) => o.setAlpha(0));
  cena.tweens.add({ targets: tela, alpha: 1, duration: 350 });
}

/*
  fimDaRodada(cena, venceu, titulo)
  O que faz:   encerra a rodada (só uma vez), para o relógio e congela os itens.
               Calcula o que o jogador leva:
                 - vitória: tudo + BONUS_VITORIA moedas; marca fase1Vencida
                 - derrota: pontos verdes integrais, mas só metade das moedas e dos resíduos
               Soma o resultado ao gameState, salva no navegador e mostra a tela
               de resultado com o botão "Jogar de novo".
  Recebe:      venceu = true/false; titulo = texto grande da tela de resultado.
  Chamada por: passarSegundo() (tempo), registrarErro() (pilha cheia)
               e verificarLixeira() (meta alcançada).
*/
function fimDaRodada(cena, venceu, titulo) {
  if (cena.acabou) return;
  cena.acabou = true;
    tocarSom(cena, venceu ? "vitoria" : "derrota");
  cena.relogio.remove();
  cena.itens.forEach((i) => i.disableInteractive());   // congela todos os itens

  let moedas = cena.moedasRodada;
  const residuos = { ...cena.residuosRodada };

  if (venceu) {
    moedas += BONUS_VITORIA;
    gameState.fase1Vencida = true;
    gameState.nivelFase1 += 1;
  } else {
    moedas = Math.floor(moedas / 2);
    Object.keys(residuos).forEach((k) => {
      residuos[k] = Math.floor(residuos[k] / 2);
    });
  }

  gameState.pontosVerdes += cena.pontosRodada;
  gameState.moedas += moedas;
  Object.keys(residuos).forEach((k) => {
    gameState.residuos[k] += residuos[k];
  });
  salvar();

  mostrarResultado(cena, venceu, titulo, cena.pontosRodada, moedas, residuos);
}
/*
  criarBotaoPausa(cena)
  O que faz:   desenha o botão de pausa (um círculo azul com o símbolo "II") no
               painel de cima, ao lado dos atalhos. Ao tocar, chama pausar().
  Chamada por: criar().
*/
function criarBotaoPausa(cena) {
  const x = 365, y = 102, r = 20;
  const g = cena.add.graphics().setDepth(30);
  g.fillStyle(0x000000, 0.2);
  g.fillCircle(x + 1, y + 3, r);                   // sombra
  g.fillStyle(0x1565c0, 1);
  g.fillCircle(x, y, r);                           // botão
  g.lineStyle(2, 0xffffff, 0.9);
  g.strokeCircle(x, y, r);                         // borda branca
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(x - 8, y - 9, 5, 18, 2);       // barra esquerda do "II"
  g.fillRoundedRect(x + 3, y - 9, 5, 18, 2);       // barra direita do "II"

  const zona = cena.add.zone(x, y, 44, 44).setInteractive({ useHandCursor: true }).setDepth(31);
  zona.on("pointerdown", () => pausar(cena));
}

/*
  pausar(cena)
  O que faz:   congela a rodada: para o relógio da cena (que também segura o
               surgimento de itens e o sumiço das mensagens), pausa as animações e
               marca cena.pausado, que faz atualizar() parar de mover os itens.
               Mostra uma tela escura com "PAUSADO" e o botão "Continuar". A tela
               escura recebe os toques, então ninguém consegue arrastar itens por baixo.
  Chamada por: o botão de pausa (criarBotaoPausa).
*/
function pausar(cena) {
  if (cena.acabou || cena.pausado) return;
  cena.pausado = true;
  cena.time.paused = true;
  cena.tweens.pauseAll();

  const tela = [];
  tela.push(cena.add.rectangle(270, 480, 540, 960, 0x000000, 0.6).setDepth(40).setInteractive());
  tela.push(cena.add.text(270, 400, "PAUSADO", estilo(48, "#ffffff", "bold")).setOrigin(0.5).setDepth(41));

  const g = cena.add.graphics().setDepth(41);
  g.fillStyle(0x000000, 0.2);
  g.fillRoundedRect(150, 475, 240, 60, 30);        // sombra
  g.fillStyle(0x43a047, 1);
  g.fillRoundedRect(150, 470, 240, 60, 30);        // botão
  tela.push(g);
  tela.push(cena.add.text(270, 500, "▶ Continuar", estilo(26, "#ffffff", "bold")).setOrigin(0.5).setDepth(42));

  const zona = cena.add.zone(270, 500, 240, 60).setInteractive({ useHandCursor: true }).setDepth(43);
  zona.on("pointerdown", () => continuar(cena, tela));
  tela.push(zona);
}

/*
  continuar(cena, tela)
  O que faz:   desfaz a pausa: apaga a tela de pausa, solta o relógio e as animações.
  Recebe:      tela = a lista de objetos da tela de pausa, criada em pausar().
  Chamada por: o botão "Continuar".
*/
function continuar(cena, tela) {
  tela.forEach((obj) => obj.destroy());
  cena.pausado = false;
  cena.time.paused = false;
  cena.tweens.resumeAll();
}

// =====================================================================
//  CENA DA FASE 1
// =====================================================================

/*
  criar()
  O que faz:   monta a rodada. Roda uma vez quando a cena começa (e de novo a cada
               "Jogar de novo", porque scene.restart() a chama outra vez).
               Em ordem:
                 1. zera as variáveis da rodada (erros, pontos, moedas, resíduos, tempo, lista de itens)
                 2. desenha as 4 lixeiras e guarda suas posições em this.lixeiras
                 3. cria o painel de cima (pontos, tempo, meta, moedas)
                 4. cria a barra da pilha de lixo e o texto de mensagens
                 5. liga o relógio que chama passarSegundo() a cada 1000 ms
                 6. cria o primeiro item e agenda os próximos
                 7. registra os eventos de arrastar (dragstart, drag, dragend)
  Chamada por: o Phaser (config.scene.create).
*/
function criar() {
  this.lixeiras = [];
  this.itens = [];                 // a lista de itens na tela
  this.erros = 0;
  this.acabou = false;
  this.pausado = false;
  this.timerMsg = null;

  this.pontosRodada = 0;
  this.moedasRodada = 0;
  this.residuosRodada = { plastico: 0, vidro: 0, papel: 0, metal: 0 };
  this.tempo = TEMPO_RODADA;
  this.meta = metaAtual();
    this.metadeAvisada = false; //incentivo de meta
      criarCenario(this);

  TIPOS.forEach((tipo, i) => {
    const x = 70 + i * 133;
    desenharLixeira(this, x, 880, tipo.cor, tipo.nome);
    this.lixeiras.push({ nome: tipo.nome, chave: tipo.chave, x: x });
  });

  criarPainelSuperior(this);
  atualizarHUD(this);

  criarPilha(this);

  //balões de fundo ao invés de mensagens (estético)
  this.balaoFundo = this.add.graphics().setDepth(15).setVisible(false);
  this.txtMsg = this.add.text(270, 195, "",
    estilo(22, "#ffffff", "bold", { align: "center", wordWrap: { width: 410 } }))
    .setOrigin(0.5)
    .setDepth(16)
    .setVisible(false);

  this.relogio = this.time.addEvent({
    delay: 1000,
    loop: true,
    callback: () => passarSegundo(this)
  });

  // primeiro item agora e, depois, um fluxo contínuo
  criarItem(this);
  agendarProximo(this);

  // Eventos de arrastar: o Phaser passa o item arrastado como segundo parâmetro (objeto).

  // O jogador pegou um item: marca só ele como segurado e o traz para a frente.
  this.input.on("dragstart", (ponteiro, objeto) => {
    objeto.segurado = true;
    objeto.setDepth(10);          // traz o item segurado para a frente dos outros
  });

  // O jogador está movendo o item: ele acompanha o mouse/dedo.
  this.input.on("drag", (ponteiro, objeto, dragX, dragY) => {
    objeto.x = dragX;
    objeto.y = dragY;
  });

  // O jogador soltou o item: libera e confere se foi solto sobre uma lixeira.
  this.input.on("dragend", (ponteiro, objeto) => {
    objeto.segurado = false;
    verificarLixeira(this, objeto);
  });

    criarAtalhos(this);
    criarBotaoPausa(this);
}

/*
  atualizar(tempo, delta)
  O que faz:   é o "game loop": roda cerca de 60 vezes por segundo.
               Percorre TODOS os itens da tela e, para cada um que não está sendo
               segurado, desce o item de acordo com a sua própria velocidade.
               Se um item passa do chão (y > 960), conta como erro e é removido.
  Recebe:      tempo = tempo total desde o início do jogo (não usado aqui);
               delta = milissegundos desde o quadro anterior. Multiplicar a
               velocidade por delta/1000 faz o movimento ser igual em qualquer computador.
  Observação:  percorre uma CÓPIA da lista ([...this.itens]) porque itens
               são removidos durante o laço.
  Chamada por: o Phaser, a cada quadro (config.scene.update).
*/
function atualizar(tempo, delta) {
  if (this.acabou || this.pausado) return;

  for (const item of [...this.itens]) {
    if (!item.segurado) {
      item.y += item.velocidade * (delta / 1000);
    }

        if (item.y > 960) {            // chegou ao chão sem ser coletado
      registrarErro(this, "Escapou! " + item.dica, item.texture.key);
      removerItem(this, item);
      if (this.acabou) return;
    }
  }
}

/*
  verificarLixeira(cena, item)
  O que faz:   decide o que aconteceu quando o jogador soltou um item.
               Um item está "sobre" uma lixeira se a distância horizontal até o
               centro dela é menor que 65 pixels e ele está na altura das lixeiras (y > 815).
               - Lixeira certa: soma pontos, moedas e resíduo da rodada, atualiza o
                 painel, remove o item e confere se a meta foi atingida (vitória).
               - Lixeira errada: registra o erro (dica + pilha de lixo) e remove o item.
               - Solto fora de qualquer lixeira: nada acontece e o item volta a cair.
  Recebe:      item = o item que foi solto (carrega a lixeiraCorreta dele).
  Chamada por: o evento dragend, dentro de criar().
*/
function verificarLixeira(cena, item) {
  if (cena.acabou) return;

  for (const lixeira of cena.lixeiras) {
    const pertoX = Math.abs(item.x - lixeira.x) < 65;
    const pertoY = item.y > 815;

    if (pertoX && pertoY) {
      if (lixeira.nome === item.lixeiraCorreta) {      // compara com o dado do próprio item
        cena.pontosRodada += PONTOS_ACERTO;
        cena.moedasRodada += MOEDAS_ACERTO;
        cena.residuosRodada[lixeira.chave] += 1;
        atualizarHUD(cena);
        removerItem(cena, item);
        tocarSom(cena, "acerto");
        mostrarPontos(cena, lixeira.x, 790, "+" + PONTOS_ACERTO, "#2e7d32");

        if (!cena.metadeAvisada && cena.pontosRodada >= cena.meta / 2) {
          cena.metadeAvisada = true;
          mostrarMensagem(cena, "Metade do caminho! Continue assim!", "acerto");
        }

        if (cena.pontosRodada >= cena.meta) {
          fimDaRodada(cena, true, "Meta alcançada! 🌱");
        }
      } else {
                registrarErro(cena, "Ops! " + item.dica, item.texture.key);
        removerItem(cena, item);
      }
      return;
    }
  }
}