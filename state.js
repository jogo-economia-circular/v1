// http://localhost:8000    py -m http.server 8000

const gameState = {
  pontosVerdes: 0,
  moedas: 0,
  residuos: { plastico: 0, vidro: 0, papel: 0, metal: 0 },
  materiais: { vigas: 0, barras: 0, tijolos: 0, cimento: 0 },
  progressoMateriais: { vigas: 0, barras: 0, tijolos: 0, cimento: 0 }, // fase 2
  casa: { paredes: false, janelas: false, telhado: false, solar: false }, // fase 3
  fase1Vencida: false,
  nivelFase1: 0
};

function salvar() {
  localStorage.setItem("cicloVerde", JSON.stringify(gameState));
}

function carregar() {
  const dados = localStorage.getItem("cicloVerde");
  if (dados) {
    Object.assign(gameState, JSON.parse(dados));
  }
}

carregar();