const usuarios = {
  "11111111111": { senha: "123", conta: "A", historicoSenhas: ["123"] },
  "22222222222": { senha: "456", conta: "B", historicoSenhas: ["456"] },
  "12345678910": { senha: "789", conta: "A", historicoSenhas: ["789"] }
};

const ativosB3 = {
  PETR4: 28.50, VALE3: 72.30, ITUB4: 31.10, BBDC4: 27.80,
  ABEV3: 14.25, MGLU3: 3.45, BBAS3: 49.10, LREN3: 18.30
};

const contas = {
  A: { nome: "Conta A", saldo: 100000, carteira: { PETR4: 300, VALE3: 200, ITUB4: 100 } },
  B: { nome: "Conta B", saldo: 10, carteira: { MGLU3: 100, BBAS3: 100 } }
};

let usuarioAtual = null;
let extrato = [];
let ordens = [];
let cpfAtual = "";
let cpfRecuperacaoAtual = "";

// Utility to strip non-digits
function limparCPF(cpf) {
  return cpf.replace(/\D/g, '');
}

// Login / Logout
function login() {
  const cpf = limparCPF(document.getElementById('cpf').value);
  const senha = document.getElementById('senha').value;
  const user = usuarios[cpf];
  if (user && user.senha === senha) {
    cpfAtual = cpf;
    usuarioAtual = JSON.parse(JSON.stringify(contas[user.conta]));
    usuarioAtual.cpf = cpf;
    extrato = [];
    ordens = [];
    document.getElementById('username').innerText = usuarioAtual.nome;
    document.getElementById('saldo').innerText = usuarioAtual.saldo.toFixed(2);
    document.getElementById('login').classList.add('hidden');
    document.getElementById('portal').classList.remove('hidden');
    atualizarCarteira();
    atualizarBook();
    preencherSelectAtivos();
    atualizarExtrato();
    atualizarOrdens();
    document.getElementById('senhaMsg').innerText = "";
  } else {
    document.getElementById('loginMsg').innerText = "CPF ou senha inválidos.";
  }
}

function logout() {
  usuarioAtual = null;
  extrato = [];
  ordens = [];
  cpfAtual = "";
  document.getElementById('portal').classList.add('hidden');
  document.getElementById('login').classList.remove('hidden');
  document.getElementById('cpf').value = "";
  document.getElementById('senha').value = "";
}

// Toggle password visibility
function toggleSenha(idCampo, elemento) {
  const campo = document.getElementById(idCampo);
  if (campo.type === "password") {
    campo.type = "text"; elemento.innerText = "🙈";
  } else {
    campo.type = "password"; elemento.innerText = "👁️";
  }
}

// Password Recovery Steps
function abrirRecuperacaoSenha() {
  document.getElementById("login").classList.add("hidden");
  document.getElementById("recuperacaoSenha").classList.remove("hidden");
  document.getElementById("msgRecuperacao").innerText = "";
}

function fecharRecuperacaoSenha() {
  document.getElementById("recuperacaoSenha").classList.add("hidden");
  document.getElementById("login").classList.remove("hidden");
}

function enviarRecuperacao() {
  const cpfDigitado = limparCPF(document.getElementById("cpfRecuperacao").value);
  if (!usuarios[cpfDigitado]) {
    document.getElementById("msgRecuperacao").innerText = "CPF não encontrado. Verifique os dados e tente novamente.";
  } else {
    cpfRecuperacaoAtual = cpfDigitado;
    const msg = document.getElementById("msgRecuperacao");
    msg.className = "success";
    msg.innerText = "Enviamos instruções para redefinição de senha para o e-mail cadastrado.";
    setTimeout(() => {
      document.getElementById("recuperacaoSenha").classList.add("hidden");
      document.getElementById("redefinirSenha").classList.remove("hidden");
    }, 2000);
  }
}

function salvarNovaSenha() {
  const nova = document.getElementById("novaSenhaRec").value;
  const conf = document.getElementById("confirmarSenhaRec").value;
  const msg = document.getElementById("msgRedefinicao");
  const temLetra = /[a-zA-Z]/.test(nova);
  const temNumero = /[0-9]/.test(nova);

  if (nova !== conf) {
    msg.innerText = "As senhas não coincidem.";
    return;
  }
  if (nova.length < 6 || !temLetra || !temNumero) {
    msg.innerText = "A senha não atende aos critérios.";
    return;
  }
  const historico = usuarios[cpfRecuperacaoAtual].historicoSenhas || [];
  if (historico.includes(nova)) {
    msg.innerText = "A nova senha não pode ser igual às anteriores.";
    return;
  }
  usuarios[cpfRecuperacaoAtual].senha = nova;
  usuarios[cpfRecuperacaoAtual].historicoSenhas = [nova, ...historico.slice(0, 2)];
  msg.className = "success";
  msg.innerText = "Senha redefinida com sucesso. Redirecionando para login...";
  setTimeout(() => {
    document.getElementById("redefinirSenha").classList.add("hidden");
    document.getElementById("login").classList.remove("hidden");
    document.getElementById("msgRedefinicao").innerText = "";
  }, 2000);
}

// Carteira, Book e Ordens
function atualizarCarteira() {
  const tbody = document.querySelector("#carteira tbody");
  tbody.innerHTML = "";
  for (let ativo in usuarioAtual.carteira) {
    tbody.innerHTML += `<tr><td>${ativo}</td><td>${usuarioAtual.carteira[ativo]}</td></tr>`;
  }
  document.getElementById("saldo").innerText = usuarioAtual.saldo.toFixed(2);
}

function atualizarBook() {
  const tbody = document.querySelector("#book tbody");
  tbody.innerHTML = "";
  for (let ativo in ativosB3) {
    tbody.innerHTML += `<tr><td>${ativo}</td><td>${ativosB3[ativo].toFixed(2)}</td></tr>`;
  }
}

function preencherSelectAtivos() {
  const select = document.getElementById("ativo");
  select.innerHTML = "";
  for (let ativo in ativosB3) {
    select.innerHTML += `<option value="${ativo}">${ativo}</option>`;
  }
}

function executarOperacao() {
  const tipo = document.getElementById('tipo').value;
  const ativo = document.getElementById('ativo').value;
  const qtd = parseInt(document.getElementById('quantidade').value);
  const valor = parseFloat(document.getElementById('valor').value);
  const cotacao = ativosB3[ativo];
  const total = qtd * valor;
  const msg = document.getElementById("mensagem");
  msg.innerText = "";

  if (isNaN(qtd) || qtd <= 0 || qtd % 100 !== 0 || isNaN(valor)) {
    msg.innerText = "Preencha quantidade válida (múltiplos de 100) e valor.";
    return;
  }
  if (tipo === "Compra" && total > usuarioAtual.saldo) {
    msg.innerText = "Saldo insuficiente para essa compra.";
    return;
  }
  if (tipo === "Venda" && (!usuarioAtual.carteira[ativo] || usuarioAtual.carteira[ativo] < qtd)) {
    msg.innerText = "Você não possui ativos suficientes para vender.";
    return;
  }
  if (Math.abs(valor - cotacao) > 5) {
    const rejeitada = { tipo, ativo, qtd, valor, total, cotacao, status: "Rejeitada", id: Date.now(), date: new Date() };
    ordens.unshift(rejeitada);
    atualizarOrdens();
    msg.innerText = "Ordem rejeitada (diferença > R$5).";
    return;
  }
  const ordem = {
    tipo, ativo, qtd, valor, total, cotacao,
    status: valor === cotacao ? "Executada" : "Aceita",
    id: Date.now(), date: new Date()
  };
  if (ordem.status === "Executada") {
    aplicarOrdem(ordem);
    extrato.unshift(ordem);
  }
  ordens.unshift(ordem);
  atualizarOrdens();
  atualizarCarteira();
  atualizarExtrato();
  msg.innerText = "Ordem enviada.";
}

function aplicarOrdem(o) {
  if (o.tipo === "Compra") {
    usuarioAtual.saldo -= o.total;
    usuarioAtual.carteira[o.ativo] = (usuarioAtual.carteira[o.ativo] || 0) + o.qtd;
  } else {
    usuarioAtual.saldo += o.total;
    usuarioAtual.carteira[o.ativo] -= o.qtd;
  }
}

function cancelarOrdem(id) {
  const index = ordens.findIndex(o => o.id === id && o.status === "Aceita");
  if (index !== -1) {
    ordens.splice(index, 1);
    atualizarOrdens();
    document.getElementById("mensagem").innerText = "Ordem cancelada.";
  }
}

function atualizarOrdens() {
  const tbody = document.querySelector("#ordens tbody");
  tbody.innerHTML = "";
  ordens.forEach(o => {
    tbody.innerHTML += `
      <tr>
        <td>${o.tipo}</td>
        <td>${o.ativo}</td>
        <td>${o.qtd}</td>
        <td>${o.valor.toFixed(2)}</td>
        <td>${o.cotacao.toFixed(2)}</td>
        <td>${o.status}</td>
        <td>${o.status === "Aceita" ? `<button class="btn-cancelar" onclick="cancelarOrdem(${o.id})">Cancelar</button>` : ""}</td>
      </tr>`;
  });
}

function atualizarExtrato(transacoes = extrato) {
  const tbody = document.querySelector("#extrato tbody");
  tbody.innerHTML = "";
  const ordenacao = document.getElementById('ordenacao')?.value || 'desc';
  const sorted = transacoes.slice().sort((a, b) => ordenacao === 'asc' ? a.date - b.date : b.date - a.date);
  sorted.forEach(e => {
    tbody.innerHTML += `
      <tr>
        <td>${e.date.toLocaleDateString()}</td>
        <td>${e.tipo}</td>
        <td>${e.ativo}</td>
        <td>${e.qtd}</td>
        <td>${e.total.toFixed(2)}</td>
      </tr>`;
  });

}

function filtrarExtrato() {
  const msg = document.getElementById("filtroMsg");
  msg.innerText = "";
  let dtIni = document.getElementById("dataInicial").value;
  let dtFim = document.getElementById("dataFinal").value;
  const hoje = new Date();
  if (!dtIni && !dtFim) {
    dtFim = hoje.toISOString().slice(0,10);
    const past = new Date(hoje);
    past.setDate(past.getDate() - 30);
    dtIni = past.toISOString().slice(0,10);
  } else if (!dtIni || !dtFim) {
    msg.innerText = "Informe data inicial e data final ou deixe ambos em branco.";
    return;
  }
  const inicio = new Date(dtIni);
  const fim = new Date(dtFim);
  if (inicio > fim) { msg.innerText = "A data inicial não pode ser maior que a data final."; return; }
  const limite = new Date(inicio);
  limite.setMonth(limite.getMonth() + 12);
  if (fim > limite) { msg.innerText = "O intervalo máximo permitido para consulta é de 12 meses."; return; }
  const filtrado = extrato.filter(e => e.date >= inicio && e.date <= fim);
  atualizarExtrato(filtrado);
}

// Auto-refresh
setInterval(() => {
  for (let ativo in ativosB3) {
    ativosB3[ativo] = parseFloat((ativosB3[ativo] + 0.01).toFixed(2));
  }
  ordens.forEach(o => {
    if (o.status === "Aceita" && o.valor === ativosB3[o.ativo]) {
      aplicarOrdem(o);
      o.status = "Executada";
      extrato.unshift(o);
    }
  });
  if (usuarioAtual) {
    atualizarBook();
    atualizarOrdens();
    atualizarCarteira();
    atualizarExtrato();
  }
}, 10000);