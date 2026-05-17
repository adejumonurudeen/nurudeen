/* === 1. WAIT FOR PAGE TO LOAD === */
window.addEventListener('DOMContentLoaded', function() {

  routeGuard();

  var page = getCurrentPage();

  if (page === 'login') {
    setupLoginPage();
  } else if (page === 'register') {
    setupRegisterPage();
  }

});


/* === 2. SHOW ALERT === */
function showAlert(alertId, message, type) {

  var alertBox = document.getElementById(alertId);

  if (!alertBox) return;

  alertBox.textContent = message;

  alertBox.classList.remove('error', 'success', 'info');
  alertBox.classList.add(type);
  alertBox.classList.remove('hidden');
}


/* === 3. HIDE ALERT === */
function hideAlert(alertId) {

  var alertBox = document.getElementById(alertId);

  if (!alertBox) return;

  alertBox.classList.add('hidden');
}


/* === 4. SHOW FIELD ERROR === */
function showFieldError(errorId, message, inputId) {

  var errorSpan = document.getElementById(errorId);

  if (errorSpan) {
    errorSpan.textContent = message;
    errorSpan.classList.remove('hidden');
  }

  if (inputId) {
    var input = document.getElementById(inputId);
    if (input) {
      input.classList.add('is-error');
    }
  }
}


/* === 5. CLEAR FIELD ERROR === */
function clearFieldError(errorId, inputId) {

  var errorSpan = document.getElementById(errorId);

  if (errorSpan) {
    errorSpan.textContent = '';
    errorSpan.classList.add('hidden');
  }

  if (inputId) {
    var input = document.getElementById(inputId);
    if (input) {
      input.classList.remove('is-error');
    }
  }
}


/* === 6. SET BUTTON LOADING === */
function setButtonLoading(btnId, isLoading, loadingText, normalText) {

  var btn = document.getElementById(btnId);

  if (!btn) return;

  if (isLoading) {
    btn.classList.add('loading');
    btn.textContent = loadingText;
    btn.disabled = true;
  } else {
    btn.classList.remove('loading');
    btn.textContent = normalText;
    btn.disabled = false;
  }
}


/* === 7. TOGGLE PASSWORD VISIBILITY === */
function setupPasswordToggle(toggleBtnId, inputId) {

  var toggleBtn = document.getElementById(toggleBtnId);
  var input = document.getElementById(inputId);

  if (!toggleBtn || !input) return;

  toggleBtn.addEventListener('click', function() {

    if (input.type === 'password') {
      input.type = 'text';
      toggleBtn.textContent = '🙈';
    } else {
      input.type = 'password';
      toggleBtn.textContent = '👁️';
    }
  });
}


/* === 8. CHECK PASSWORD STRENGTH === */
function checkPasswordStrength(password) {

  if (!password || password.length === 0) {
    return '';
  }

  if (password.length < 6) {
    return 'weak';
  }

  var hasUpper  = /[A-Z]/.test(password);
  var hasLower  = /[a-z]/.test(password);
  var hasNumber = /[0-9]/.test(password);
  var hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (password.length >= 8 && hasUpper && hasLower && hasNumber && hasSymbol) {
    return 'strong';
  }

  if (password.length >= 6 && (hasUpper || hasLower) && hasNumber) {
    return 'medium';
  }

  return 'weak';
}


/* === 9. UPDATE STRENGTH BAR === */
function updateStrengthBar(password) {

  var strengthFill  = document.getElementById('strengthFill');
  var strengthLabel = document.getElementById('strengthLabel');

  if (!strengthFill || !strengthLabel) return;

  var strength = checkPasswordStrength(password);

  strengthFill.classList.remove('weak', 'medium', 'strong');
  strengthLabel.classList.remove('weak', 'medium', 'strong');

  if (strength === '') {
    strengthLabel.textContent = '';

  } else if (strength === 'weak') {
    strengthFill.classList.add('weak');
    strengthLabel.classList.add('weak');
    strengthLabel.textContent = 'Weak — try adding numbers and symbols';

  } else if (strength === 'medium') {
    strengthFill.classList.add('medium');
    strengthLabel.classList.add('medium');
    strengthLabel.textContent = 'Medium — add uppercase and symbols';

  } else if (strength === 'strong') {
    strengthFill.classList.add('strong');
    strengthLabel.classList.add('strong');
    strengthLabel.textContent = 'Strong — great password!';
  }
}


/* === 10. VALIDATE EMAIL FORMAT === */
function isValidEmail(email) {
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailPattern.test(email);
}


/* === 11. SETUP LOGIN PAGE === */
function setupLoginPage() {

  setupPasswordToggle('togglePassword', 'loginPassword');

  var emailInput = document.getElementById('loginEmail');
  if (emailInput) {
    emailInput.addEventListener('input', function() {
      clearFieldError('emailError', 'loginEmail');
      hideAlert('loginAlert');
    });
  }

  var passwordInput = document.getElementById('loginPassword');
  if (passwordInput) {
    passwordInput.addEventListener('input', function() {
      clearFieldError('passwordError', 'loginPassword');
      hideAlert('loginAlert');
    });
  }

  var loginBtn = document.getElementById('loginBtn');
  if (loginBtn) {
    loginBtn.addEventListener('click', function() {
      handleLogin();
    });
  }

  document.addEventListener('keydown', function(event) {
    if (event.key === 'Enter') {
      handleLogin();
    }
  });
}


/* === 12. HANDLE LOGIN === */
function handleLogin() {

  var email    = document.getElementById('loginEmail').value.trim();
  var password = document.getElementById('loginPassword').value.trim();

  var valid = true;

  if (!email) {
    showFieldError('emailError', 'Please enter your email address.', 'loginEmail');
    valid = false;
  } else if (!isValidEmail(email)) {
    showFieldError('emailError', 'Please enter a valid email address.', 'loginEmail');
    valid = false;
  }

  if (!password) {
    showFieldError('passwordError', 'Please enter your password.', 'loginPassword');
    valid = false;
  }

  if (!valid) return;

  setButtonLoading('loginBtn', true, 'Logging in...', 'Log In');

  var credentials = {
    email: email,
    password: password
  };

  apiLogin(credentials, function(error, response) {

    setButtonLoading('loginBtn', false, 'Logging in...', 'Log In');

    if (error) {
      showAlert('loginAlert', error.message || 'Login failed. Please try again.', 'error');
      return;
    }

    if (response && response.token) {
      saveAuthData(response.token, response.user);
      showAlert('loginAlert', 'Login successful! Redirecting...', 'success');

      setTimeout(function() {
        redirectAfterLogin();
      }, 800);

    } else {
      showAlert('loginAlert', 'Something went wrong. Please try again.', 'error');
    }

  });
}


/* === 13. SETUP REGISTER PAGE === */
function setupRegisterPage() {

  setupPasswordToggle('toggleRegisterPassword', 'registerPassword');
  setupPasswordToggle('toggleConfirmPassword', 'registerConfirm');

  var nameInput = document.getElementById('registerName');
  if (nameInput) {
    nameInput.addEventListener('input', function() {
      clearFieldError('nameError', 'registerName');
      hideAlert('registerAlert');
    });
  }

  var emailInput = document.getElementById('registerEmail');
  if (emailInput) {
    emailInput.addEventListener('input', function() {
      clearFieldError('registerEmailError', 'registerEmail');
      hideAlert('registerAlert');
    });
  }

  var passwordInput = document.getElementById('registerPassword');
  if (passwordInput) {
    passwordInput.addEventListener('input', function() {
      updateStrengthBar(this.value);
      clearFieldError('registerPasswordError', 'registerPassword');
      hideAlert('registerAlert');
    });
  }

  var confirmInput = document.getElementById('registerConfirm');
  if (confirmInput) {
    confirmInput.addEventListener('input', function() {
      clearFieldError('confirmPasswordError', 'registerConfirm');
      hideAlert('registerAlert');
    });
  }

  var termsCheckbox = document.getElementById('agreeTerms');
  if (termsCheckbox) {
    termsCheckbox.addEventListener('change', function() {
      clearFieldError('termsError', null);
      hideAlert('registerAlert');
    });
  }

  var registerBtn = document.getElementById('registerBtn');
  if (registerBtn) {
    registerBtn.addEventListener('click', function() {
      handleRegister();
    });
  }

  document.addEventListener('keydown', function(event) {
    if (event.key === 'Enter') {
      handleRegister();
    }
  });
}


/* === 14. HANDLE REGISTER === */
function handleRegister() {

  var name     = document.getElementById('registerName').value.trim();
  var email    = document.getElementById('registerEmail').value.trim();
  var password = document.getElementById('registerPassword').value.trim();
  var confirm  = document.getElementById('registerConfirm').value.trim();
  var termsChecked = document.getElementById('agreeTerms').checked;

  var valid = true;

  if (!name) {
    showFieldError('nameError', 'Please enter your full name.', 'registerName');
    valid = false;
  } else if (name.length < 2) {
    showFieldError('nameError', 'Name must be at least 2 characters.', 'registerName');
    valid = false;
  }

  if (!email) {
    showFieldError('registerEmailError', 'Please enter your email address.', 'registerEmail');
    valid = false;
  } else if (!isValidEmail(email)) {
    showFieldError('registerEmailError', 'Please enter a valid email address.', 'registerEmail');
    valid = false;
  }

  if (!password) {
    showFieldError('registerPasswordError', 'Please create a password.', 'registerPassword');
    valid = false;
  } else if (checkPasswordStrength(password) === 'weak') {
    showFieldError(
      'registerPasswordError',
      'Password is too weak. Use 6+ characters with letters and numbers.',
      'registerPassword'
    );
    valid = false;
  }

  if (!confirm) {
    showFieldError('confirmPasswordError', 'Please confirm your password.', 'registerConfirm');
    valid = false;
  } else if (password !== confirm) {
    showFieldError('confirmPasswordError', 'Passwords do not match.', 'registerConfirm');
    valid = false;
  }

  if (!termsChecked) {
    showFieldError('termsError', 'You must agree to the Terms of Service.', null);
    valid = false;
  }

  if (!valid) return;

  setButtonLoading('registerBtn', true, 'Creating account...', 'Create Account');

  var userData = {
    name: name,
    email: email,
    password: password
  };

  apiRegister(userData, function(error, response) {

    setButtonLoading('registerBtn', false, 'Creating account...', 'Create Account');

    if (error) {
      showAlert('registerAlert', error.message || 'Registration failed. Please try again.', 'error');
      return;
    }

    if (response) {
      showAlert(
        'registerAlert',
        'Account created successfully! Redirecting to login...',
        'success'
      );

      setTimeout(function() {
        navigateTo('login');
      }, 1500);
    }

  });
}