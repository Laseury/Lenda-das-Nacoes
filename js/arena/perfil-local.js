// Um ciclo do navegador só substitui o perfil instalado após a validação.
try {
  const local = JSON.parse(localStorage.getItem('arena.ia.aprovada.v1'));
  if (local && Object.keys(local).length===7 && Object.values(local).every(n=>Number.isFinite(n) && Math.abs(n)<20))
    globalThis.AR_POLITICA = local;
} catch { /* O jogo continua com o perfil do projeto quando o armazenamento está desativado. */ }
