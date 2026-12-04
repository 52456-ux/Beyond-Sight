// Login: the server checks the password and returns a JWT token.
const form = document.getElementById('login-form');

function checkEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

form.addEventListener('submit', async function(event) {
  event.preventDefault();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const message = document.getElementById('login-message');
  const emailError = document.getElementById('login-email-error');
  const passwordError = document.getElementById('login-password-error');

  emailError.textContent = '';
  passwordError.textContent = '';
  message.hidden = false;

  let valid = true;
  if (!email) { emailError.textContent = 'Enter your email.'; valid = false; }
  else if (!checkEmail(email)) { emailError.textContent = 'Enter a valid email.'; valid = false; }
  if (!password) { passwordError.textContent = 'Enter your password.'; valid = false; }
  if (!valid) { message.textContent = 'Please check the form.'; return; }

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Login failed.');

    // The token is sent with requests to protected backend routes.
    localStorage.setItem('beyondSightToken', data.token);
    localStorage.setItem('beyondSightUser', JSON.stringify(data.user));
    message.textContent = 'Login successful. Welcome, ' + data.user.fullName + '!';
    setTimeout(() => { window.location.href = 'index.html'; }, 900);
  } catch (error) {
    message.textContent = error.message || 'Could not connect to the server.';
  }
});
