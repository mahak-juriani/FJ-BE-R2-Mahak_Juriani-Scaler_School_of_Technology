/* =============================================
   app.js — Login / Register page logic
============================================= */

// If already logged in, go straight to dashboard
if (localStorage.getItem('token')) {
  window.location.href = '/dashboard.html'
}

function showTab(tab) {
  document.getElementById('form-login').style.display = tab === 'login' ? 'block' : 'none'
  document.getElementById('form-register').style.display = tab === 'register' ? 'block' : 'none'
  document.getElementById('tab-login').classList.toggle('active', tab === 'login')
  document.getElementById('tab-register').classList.toggle('active', tab === 'register')
  clearMessages()
}

function showError(msg) {
  const el = document.getElementById('auth-error')
  el.textContent = msg
  el.style.display = 'block'
  document.getElementById('auth-success').style.display = 'none'
}

function showSuccess(msg) {
  const el = document.getElementById('auth-success')
  el.textContent = msg
  el.style.display = 'block'
  document.getElementById('auth-error').style.display = 'none'
}

function clearMessages() {
  document.getElementById('auth-error').style.display = 'none'
  document.getElementById('auth-success').style.display = 'none'
}

async function handleLogin(e) {
  e.preventDefault()
  const email = document.getElementById('login-email').value.trim()
  const password = document.getElementById('login-password').value
  const btn = document.getElementById('btn-login')

  clearMessages()
  btn.disabled = true
  btn.textContent = 'Logging in…'

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    const data = await res.json()

    if (data.token) {
      localStorage.setItem('token', data.token)
      window.location.href = '/dashboard.html'
    } else {
      showError(data.message || 'Login failed. Check your credentials.')
    }
  } catch (err) {
    showError('Network error. Please try again.')
  } finally {
    btn.disabled = false
    btn.textContent = 'Login'
  }
}

async function handleRegister(e) {
  e.preventDefault()
  const name = document.getElementById('reg-name').value.trim()
  const email = document.getElementById('reg-email').value.trim()
  const password = document.getElementById('reg-password').value
  const btn = document.getElementById('btn-register')

  clearMessages()
  btn.disabled = true
  btn.textContent = 'Creating account…'

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    })
    const data = await res.json()

    if (res.ok) {
      showSuccess('Account created! You can now log in.')
      document.getElementById('form-register').reset()
      setTimeout(() => showTab('login'), 1500)
    } else {
      showError(data.message || 'Registration failed.')
    }
  } catch (err) {
    showError('Network error. Please try again.')
  } finally {
    btn.disabled = false
    btn.textContent = 'Create Account'
  }
}