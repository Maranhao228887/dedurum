// Só configura e desenha o botão do Google.
// O login em si (envio do token ao servidor) fica em js/auth.js.
const GOOGLE_CLIENT_ID = '14529111101-p9n4s3une9pc0qkttpgcpr3bgepaldc0.apps.googleusercontent.com';

function iniciarGoogle(tentativas = 0) {
  const botao = document.getElementById('googleBtn');
  if (!botao) return;

  // A biblioteca do Google carrega de forma assíncrona: tenta de novo por ~5s.
  if (!window.google?.accounts?.id) {
    if (tentativas < 50) setTimeout(() => iniciarGoogle(tentativas + 1), 100);
    else console.warn('Biblioteca do Google não carregou.');
    return;
  }

  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    // Chama a função no momento do clique, então a ordem dos scripts não importa.
    callback: (resposta) => window.handleCredentialResponse?.(resposta)
  });

  window.google.accounts.id.renderButton(botao, {
    theme: 'filled_black',
    size: 'large',
    shape: 'pill',
    text: 'continue_with'
  });
}

window.addEventListener('load', () => iniciarGoogle());