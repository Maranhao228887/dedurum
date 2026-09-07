function handleCredentialResponse(response) {
  const payloadBase64 = response.credential.split('.')[1];
  const decodedData = JSON.parse(atob(payloadBase64));

  console.log('Token recebido:', response.credential);
  console.log('Usuário logado:', decodedData.name, decodedData.email);

  localStorage.setItem('user', JSON.stringify({
    name: decodedData.name,
    email: decodedData.email,
    picture: decodedData.picture
  }));

  const loginContainer = document.getElementById('login-container');
  if (loginContainer) {
    loginContainer.style.display = 'none';
  }

  alert(`Bem-vindo, ${decodedData.name}!`);
}

window.addEventListener('load', function () {
  const googleButton = document.getElementById('googleBtn');

  if (!googleButton || !window.google || !window.google.accounts) {
    return;
  }

  window.google.accounts.id.initialize({
    client_id: '14529111101-p9n4s3une9pc0qkttpgcpr3bgepaldc0.apps.googleusercontent.com',
    callback: handleCredentialResponse
  });

  window.google.accounts.id.renderButton(
    googleButton,
    { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with' }
  );
});
