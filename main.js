// =====================================================================
//  CICLO VERDE - BASE DO JOGO
//  Funções compartilhadas por todas as fases (textos, botões, mensagens,
//  cenário, ícones, sons, atalhos) e a configuração do Phaser.
//  Este arquivo é carregado POR ÚLTIMO (veja o index.html), porque a
//  configuração precisa que as funções de todas as fases já existam.
// =====================================================================


// ---------------------------------------------------------------------
//  CONSTANTES GERAIS
// ---------------------------------------------------------------------
const SOM_LIGADO = true;        // false = jogo sem som
const MOSTRAR_ATALHOS = true;   // botões 1, 2 e 3 no canto, para pular entre fases (só para testes)

// Fonte de todos os textos do jogo (carregada do Google Fonts no index.html).
// Se a Fredoka não carregar, o navegador usa as seguintes, nessa ordem.
const FONTE = "Fredoka, 'Trebuchet MS', Arial, sans-serif";


// =====================================================================
//  FUNÇÕES AUXILIARES
// =====================================================================

/*
  estilo(tamanho, cor, peso, extra)
  O que faz:   monta o objeto de estilo de um texto já com a fonte do jogo (FONTE),
               para não repetir fontFamily em cada texto.
  Recebe:      tamanho = tamanho em pixels (número); cor = cor em texto ("#ffffff");
               peso = "bold" ou "normal" (opcional); extra = outros campos opcionais,
               como align, backgroundColor, padding, wordWrap.
  Devolve:     o objeto de estilo, pronto para usar em this.add.text(...).
  Chamada por: quase todas as funções que escrevem texto na tela.
*/
function estilo(tamanho, cor, peso, extra) {
  return Object.assign({
    fontFamily: FONTE,
    fontSize: tamanho + "px",
    color: cor,
    fontStyle: peso || "normal"
  }, extra || {});
}

/*
  criarAtalhos(cena)
  O que faz:   desenha três botõezinhos (1, 2 e 3) no canto superior direito, que pulam
               direto para a Fase 1, 2 ou 3. O botão da fase atual fica verde e não faz
               nada. Só aparece se MOSTRAR_ATALHOS for true (para testes).
  Chamada por: criar() (Fase 1), criarFase2() e criarFase3().
*/
function criarAtalhos(cena) {
  if (!MOSTRAR_ATALHOS) return;

  const fases = ["Fase1", "Fase2", "Fase3"];
  fases.forEach((nome, i) => {
    const x = 420 + i * 45;
    const y = 102;
    const atual = (cena.scene.key === nome);      // estamos nesta fase agora?

    const g = cena.add.graphics().setDepth(30);
    g.fillStyle(atual ? 0x43a047 : 0x37474f, 0.85);
    g.fillRoundedRect(x - 18, y - 18, 36, 36, 10);
    g.lineStyle(2, 0xffffff, 0.9);
    g.strokeRoundedRect(x - 18, y - 18, 36, 36, 10);

    cena.add.text(x, y, String(i + 1), estilo(20, "#ffffff", "bold")).setOrigin(0.5).setDepth(31);

    const zona = cena.add.zone(x, y, 36, 36).setInteractive({ useHandCursor: true }).setDepth(32);
    zona.on("pointerdown", () => {
      if (!atual) cena.scene.start(nome);
    });
  });
}

/*
  tocarSom(cena, tipo)
  O que faz:   toca um efeito sonoro gerado por código (sem arquivos de áudio): uma
               sequência de notas, cada uma com uma frequência (Hz), um instante de
               início e uma duração. Cada nota é um oscilador ligado a um controle de
               volume que sobe rápido e desce suavemente, para não dar "estalo".
  Recebe:      tipo = "acerto", "erro", "vitoria" ou "derrota".
  Chamada por: verificarLixeira(), registrarErro() e fimDaRodada().
*/
function tocarSom(cena, tipo) {
  if (!SOM_LIGADO) return;
  const ctx = cena.sound.context;                  // o contexto de áudio que o Phaser já criou
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume();     // navegadores só liberam o som depois de um toque

  const SONS = {                                   // [frequência, início, duração], em Hz e segundos
    acerto:  [[660, 0, 0.09], [880, 0.09, 0.14]],
    erro:    [[160, 0, 0.28]],
    vitoria: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.35]],
    derrota: [[392, 0, 0.2], [330, 0.2, 0.2], [262, 0.4, 0.4]]
  };

  const t0 = ctx.currentTime;
  SONS[tipo].forEach(([freq, inicio, dur]) => {
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    osc.type = (tipo === "erro") ? "sawtooth" : "sine";
    osc.frequency.value = freq;

    ganho.gain.setValueAtTime(0.0001, t0 + inicio);
    ganho.gain.exponentialRampToValueAtTime(0.25, t0 + inicio + 0.01);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + inicio + dur);

    osc.connect(ganho);
    ganho.connect(ctx.destination);
    osc.start(t0 + inicio);
    osc.stop(t0 + inicio + dur + 0.02);
  });
}

/*
  desenharPainel(cena, x, y, w, h, cor)
  O que faz:   desenha um painel arredondado (uma "pílula") para o painel de cima:
               sombra suave, fundo colorido e borda branca. Fica à frente dos itens
               que caem (depth 5).
  Recebe:      x, y = canto superior esquerdo; w, h = largura e altura; cor = cor do fundo.
  Chamada por: criarPainelSuperior().
*/
function desenharPainel(cena, x, y, w, h, cor) {
  const g = cena.add.graphics().setDepth(5);

  g.fillStyle(0x000000, 0.15);
  g.fillRoundedRect(x + 2, y + 4, w, h, 18);       // sombra

  g.fillStyle(cor, 0.95);
  g.fillRoundedRect(x, y, w, h, 18);               // fundo

  g.lineStyle(3, 0xffffff, 0.9);
  g.strokeRoundedRect(x, y, w, h, 18);             // borda branca
}

/*
  desenharFolha(cena, cx, cy, tam)
  O que faz:   desenha o ícone da folha (pontos verdes) por código. A folha é um
               polígono em forma de "gota pontuda", gerado ponto a ponto: ao longo do
               comprimento, a largura segue uma curva de seno (zero nas pontas e máxima
               no meio). O resultado é girado em 45 graus, com contorno e uma nervura.
  Recebe:      cx, cy = centro do ícone; tam = comprimento da folha, em pixels.
  Chamada por: criarPainelSuperior().
*/
function desenharFolha(cena, cx, cy, tam) {
  const g = cena.add.graphics().setDepth(6);
  const ang = -Math.PI / 4;                        // inclinação da folha
  const meiaLargura = tam * 0.27;

  // converte uma posição (u ao longo da folha, v para o lado) em coordenadas da tela, já girada
  const girar = (u, v) => ({
    x: cx + u * Math.cos(ang) - v * Math.sin(ang),
    y: cy + u * Math.sin(ang) + v * Math.cos(ang)
  });

  const N = 14;
  const pontos = [];
  for (let i = 0; i <= N; i++) {                   // um lado da folha, da base até a ponta
    const t = i / N;
    pontos.push(girar((t - 0.5) * tam, Math.sin(Math.PI * t) * meiaLargura));
  }
  for (let i = N; i >= 0; i--) {                   // o outro lado, voltando
    const t = i / N;
    pontos.push(girar((t - 0.5) * tam, -Math.sin(Math.PI * t) * meiaLargura));
  }

  g.fillStyle(0x43a047, 1);
  g.fillPoints(pontos, true);
  g.lineStyle(2, 0x1b5e20, 1);
  g.strokePoints(pontos, true);

  const base = girar(-tam * 0.42, 0);
  const ponta = girar(tam * 0.38, 0);
  g.lineStyle(2, 0xc8e6c9, 1);
  g.lineBetween(base.x, base.y, ponta.x, ponta.y); // nervura central
}

/*
  desenharMoeda(cena, cx, cy, r)
  O que faz:   desenha o ícone da moeda: círculo dourado com um anel mais claro por
               dentro e um pequeno brilho.
  Recebe:      cx, cy = centro; r = raio em pixels.
  Chamada por: criarPainelSuperior().
*/
function desenharMoeda(cena, cx, cy, r) {
  const g = cena.add.graphics().setDepth(6);

  g.fillStyle(0x000000, 0.2);
  g.fillCircle(cx + 1, cy + 3, r);                 // sombra
  g.fillStyle(0xf9a825, 1);
  g.fillCircle(cx, cy, r);                         // borda dourada
  g.fillStyle(0xffd54f, 1);
  g.fillCircle(cx, cy, r * 0.78);                  // face da moeda
  g.lineStyle(2, 0xf57f17, 1);
  g.strokeCircle(cx, cy, r * 0.78);                // anel interno
  g.fillStyle(0xffffff, 0.5);
  g.fillCircle(cx - r * 0.3, cy - r * 0.3, r * 0.18); // brilho
}

/*
  desenharEstrela(cena, cx, cy, r)
  O que faz:   desenha o ícone da estrela (meta): um polígono de 5 pontas, gerado
               alternando pontos no raio externo e em um raio interno menor.
  Recebe:      cx, cy = centro; r = raio externo em pixels.
  Chamada por: criarPainelSuperior().
*/
function desenharEstrela(cena, cx, cy, r) {
  const g = cena.add.graphics().setDepth(6);
  const pontos = [];

  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + i * Math.PI / 5;    // começa apontando para cima
    const raio = (i % 2 === 0) ? r : r * 0.45;     // pontas e reentrâncias
    pontos.push({ x: cx + raio * Math.cos(ang), y: cy + raio * Math.sin(ang) });
  }

  g.fillStyle(0xffca28, 1);
  g.fillPoints(pontos, true);
  g.lineStyle(2, 0xf57f17, 1);
  g.strokePoints(pontos, true);
}

/*
  criarCenario(cena)
  O que faz:   desenha o fundo da Fase 1 por código, em camadas (depth negativo, sempre
               atrás de tudo): céu em degradê, nuvens que flutuam devagar, silhueta de
               cidade com janelas, dois morros verdes, duas árvores e o chão de madeira
               onde ficam as lixeiras. É estático (desenhado uma vez), então não pesa no jogo.
  Chamada por: criar(), uma vez por rodada.
*/
function criarCenario(cena) {
  // céu em degradê (azul mais forte em cima, claro embaixo)
  const ceu = cena.add.graphics().setDepth(-10);
  ceu.fillGradientStyle(0x5bb8f0, 0x5bb8f0, 0xcfefff, 0xcfefff, 1);
  ceu.fillRect(0, 0, 540, 960);

  // nuvens: três círculos e uma base achatada, que vão e voltam devagar (tween com yoyo)
  const nuvem = (x, y, e, duracao) => {
    const n = cena.add.graphics({ x: x, y: y }).setDepth(-9);
    n.fillStyle(0xffffff, 0.9);
    n.fillCircle(0, 0, 26 * e);
    n.fillCircle(30 * e, -10 * e, 32 * e);
    n.fillCircle(62 * e, 0, 26 * e);
    n.fillEllipse(31 * e, 12 * e, 100 * e, 30 * e);
    cena.tweens.add({ targets: n, x: x + 60, duration: duracao, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  };
  nuvem(50, 190, 1, 9000);
  nuvem(320, 270, 0.8, 12000);
  nuvem(140, 400, 0.6, 15000);

  // cidade ao fundo: prédios de larguras e alturas fixas, com janelinhas
  const cidade = cena.add.graphics().setDepth(-8);
  const larguras = [60, 50, 70, 55, 65, 50, 60, 55, 70, 50];
  const alturas  = [160, 230, 190, 270, 210, 150, 250, 200, 170, 220];
  let x = -5;
  larguras.forEach((w, i) => {
    const topo = 830 - alturas[i];
    cidade.fillStyle(0x9cc3de, 1);
    cidade.fillRect(x, topo, w, alturas[i]);
    cidade.fillStyle(0xbcd8ec, 1);
    for (let yy = topo + 14; yy < 800; yy += 26) {
      for (let xx = x + 10; xx < x + w - 14; xx += 18) {
        cidade.fillRect(xx, yy, 8, 12);
      }
    }
    x += w + 2;
  });

  // morros verdes
  const morros = cena.add.graphics().setDepth(-7);
  morros.fillStyle(0x7cc576, 1);
  morros.fillEllipse(110, 870, 440, 220);
  morros.fillStyle(0x5aa95a, 1);
  morros.fillEllipse(440, 885, 480, 240);

  // árvores: tronco e três círculos de copa
  const arvore = (ax, ay, s) => {
    const a = cena.add.graphics().setDepth(-6);
    a.fillStyle(0x6d4c41, 1);
    a.fillRect(ax - 6 * s, ay - 40 * s, 12 * s, 40 * s);
    a.fillStyle(0x2e7d32, 1);
    a.fillCircle(ax, ay - 66 * s, 34 * s);
    a.fillStyle(0x43a047, 1);
    a.fillCircle(ax - 16 * s, ay - 52 * s, 24 * s);
    a.fillCircle(ax + 16 * s, ay - 52 * s, 24 * s);
  };
  arvore(55, 862, 1.1);
  arvore(175, 872, 0.8);

  // chão de madeira atrás das lixeiras
  const chao = cena.add.graphics().setDepth(-5);
  chao.fillStyle(0xb08968, 1);
  chao.fillRect(0, 868, 540, 92);
  chao.fillStyle(0x8d6e63, 1);
  chao.fillRect(0, 868, 540, 6);                 // borda de cima, mais escura
  chao.lineStyle(2, 0x8d6e63, 1);
  chao.lineBetween(0, 905, 540, 905);
  chao.lineBetween(0, 935, 540, 935);
}

/*
  mostrarMensagem(cena, texto, tipo)
  O que faz:   mostra o texto de dica dentro de um balão arredondado que se ajusta ao
               tamanho do texto. O balão some depois de 2 segundos. Se já havia uma
               mensagem agendada para sumir, cancela essa para a nova não desaparecer
               cedo demais.
  Recebe:      texto = a frase; tipo = "acerto" (balão verde) ou qualquer outro valor,
               como "erro" ou nada (balão laranja).
  Chamada por: registrarErro() e verificarLixeira().
*/
function mostrarMensagem(cena, texto, tipo) {
  const cor = (tipo === "acerto") ? 0x2e7d32 : 0xd84315;

  cena.txtMsg.setText(texto).setVisible(true);

  // o balão é um retângulo arredondado um pouco maior que o texto já escrito
  const w = cena.txtMsg.width + 44;
  const h = cena.txtMsg.height + 26;
  const x = cena.txtMsg.x - w / 2;
  const y = cena.txtMsg.y - h / 2;

  cena.balaoFundo.clear().setVisible(true);
  cena.balaoFundo.fillStyle(0x000000, 0.2);
  cena.balaoFundo.fillRoundedRect(x + 3, y + 5, w, h, 20);     // sombra
  cena.balaoFundo.fillStyle(cor, 0.95);
  cena.balaoFundo.fillRoundedRect(x, y, w, h, 20);             // fundo colorido
  cena.balaoFundo.lineStyle(3, 0xffffff, 0.9);
  cena.balaoFundo.strokeRoundedRect(x, y, w, h, 20);           // borda branca

  if (cena.timerMsg) {
    cena.timerMsg.remove();
  }
  cena.timerMsg = cena.time.delayedCall(2000, () => {
    cena.txtMsg.setVisible(false);
    cena.balaoFundo.setVisible(false);
  });
}


/*
  criarBotao(cena, x, y, texto, cor, acao)
  O que faz:   cria um botão arredondado com sombra: um desenho (Graphics), o texto e
               uma "zona" invisível por cima, que é a área que reage ao clique.
  Recebe:      x, y = centro do botão; texto = rótulo; cor = cor do fundo;
               acao = a função executada quando o botão é clicado.
  Devolve:     uma lista com o desenho e o texto (para poderem aparecer com fade).
  Chamada por: mostrarResultado().
*/
function criarBotao(cena, x, y, texto, cor, acao, largura) {
  const w = largura || 260, h = 60;  // ganha parâmetro opcional de largura 

  const g = cena.add.graphics().setDepth(22);
  g.fillStyle(0x000000, 0.2);
  g.fillRoundedRect(x - w / 2, y - h / 2 + 5, w, h, 30);   // sombra
  g.fillStyle(cor, 1);
  g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 30);       // corpo

  const t = cena.add.text(x, y, texto, estilo(largura ? 22 : 26, "#ffffff", "bold")).setOrigin(0.5).setDepth(23);

  const zona = cena.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }).setDepth(24);
  zona.on("pointerdown", acao);

  return [g, t];
}


// =====================================================================
//  CONFIGURAÇÃO DO JOGO
//  Diz ao Phaser o tamanho da tela, a cor de fundo, como escalar na janela
//  (Scale.FIT mantém a proporção e centraliza) e quais funções formam a cena:
//    preload -> precarregar (carrega as imagens)
//    create  -> criar       (monta a rodada)
//    update  -> atualizar   (game loop, ~60x por segundo)
// =====================================================================

// As cenas do jogo. A primeira da lista (depois de ordenar por COMECAR_NA) é a que abre primeiro.
const CENAS = [
  { key: "Fase1", preload: precarregar, create: criar, update: atualizar },
  { key: "Fase2", preload: precarregarFase2, create: criarFase2 },
  { key: "Fase3", preload: precarregarFase3, create: criarFase3 }
];
const COMECAR_NA = "Fase1";   // para testar a Fase 2 direto, troque por "Fase2"
const CENAS_ORDENADAS = [
  ...CENAS.filter((c) => c.key === COMECAR_NA),
  ...CENAS.filter((c) => c.key !== COMECAR_NA)
];

const config = {
  type: Phaser.AUTO,
  width: 540,
  height: 960,
  backgroundColor: "#87ceeb",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: CENAS_ORDENADAS
};

// Liga o motor do jogo, mas só depois de a fonte Fredoka (normal e negrito) ter carregado.
// Sem essa espera, o Phaser poderia desenhar os textos na fonte de reserva e eles
// ficariam assim para sempre. Se a fonte falhar (sem internet), o jogo inicia do mesmo jeito.
Promise.all([
  document.fonts.load("normal 24px Fredoka", "Aáçãõ"),
  document.fonts.load("bold 24px Fredoka", "Aáçãõ")
]).catch(() => {}).then(() => {
  new Phaser.Game(config);
});