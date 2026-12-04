// Registration form: send the details to the backend and save them in SQLite.
const form = document.getElementById('register-form');

function showError(id, text) {
  document.getElementById(id).textContent = text;
}

function checkEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

function getAge(birthday) {
  const birthDate = new Date(birthday);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDifference = today.getMonth() - birthDate.getMonth();
  if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
}

function validateForm() {
  let valid = true;
  const name = document.getElementById('full-name').value.trim();
  const email = document.getElementById('email').value.trim();
  const birthday = document.getElementById('birthday').value;
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;
  const topic = document.getElementById('topic').value;
  const consent = document.getElementById('consent').checked;

  if (!name) { showError('name-error', 'Enter your full name.'); valid = false; }
  else showError('name-error', '');

  if (!email) { showError('email-error', 'Enter your email.'); valid = false; }
  else if (!checkEmail(email)) { showError('email-error', 'Enter a valid email address.'); valid = false; }
  else showError('email-error', '');

  if (!birthday) { showError('birthday-error', 'Choose your birthday.'); valid = false; }
  else if (getAge(birthday) < 13) { showError('birthday-error', 'You must be at least 13 years old.'); valid = false; }
  else showError('birthday-error', '');

  if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    showError('password-error', 'Use 8+ characters, uppercase, lowercase and a number.'); valid = false;
  } else showError('password-error', '');

  if (!confirmPassword) { showError('confirm-error', 'Confirm your password.'); valid = false; }
  else if (password !== confirmPassword) { showError('confirm-error', 'Passwords do not match.'); valid = false; }
  else showError('confirm-error', '');

  if (!topic) { showError('topic-error', 'Choose a favorite topic.'); valid = false; }
  else showError('topic-error', '');

  if (!consent) { showError('consent-error', 'Please agree to the privacy terms.'); valid = false; }
  else showError('consent-error', '');

  return valid;
}

form.addEventListener('submit', async function(event) {
  event.preventDefault();
  const message = document.getElementById('register-message');
  message.hidden = false;
  message.textContent = '';

  if (!validateForm()) {
    message.textContent = 'Please correct the fields marked above.';
    return;
  }

  const userData = {
    fullName: document.getElementById('full-name').value.trim(),
    email: document.getElementById('email').value.trim(),
    birthday: document.getElementById('birthday').value,
    password: document.getElementById('password').value,
    topic: document.getElementById('topic').value
  };

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Registration failed.');

    message.textContent = 'Registration successful! Redirecting to login...';
    form.reset();
    setTimeout(() => { window.location.href = 'login.html'; }, 1200);
  } catch (error) {
    message.textContent = error.message || 'Could not connect to the server. Please try again.';
  }
});
