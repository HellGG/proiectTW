export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

const TOKEN_KEY = 'horeca_cost_controller_token'
let onUnauthorized = () => {}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

async function request(path, options = {}) {
  const token = getToken()
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    if (response.status === 401 && token && !path.startsWith('/auth/')) {
      onUnauthorized()
    }
    throw new Error(body.error ?? `Server error: ${response.status}`)
  }

  return response.status === 204 ? null : response.json()
}

export function login(email, parola) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, parola }),
  })
}

export function register(nume, email, parola) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ nume, email, parola }),
  })
}

export function fetchMe() {
  return request('/auth/me')
}

export function fetchRecipes() {
  return request('/recipes')
}

export function fetchCategories() {
  return request('/categories')
}

export function fetchIngredients() {
  return request('/ingredients')
}

export function createIngredient(ingredient) {
  return request('/ingredients', {
    method: 'POST',
    body: JSON.stringify(ingredient),
  })
}

export function updateIngredient(id, changes) {
  return request(`/ingredients/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  })
}

export function fetchRecipe(id) {
  return request(`/recipes/${id}`)
}

export function createRecipe(recipe) {
  return request('/recipes', {
    method: 'POST',
    body: JSON.stringify(recipe),
  })
}

export function updateRecipe(id, changes) {
  return request(`/recipes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  })
}

export function deleteRecipe(id) {
  return request(`/recipes/${id}`, {
    method: 'DELETE',
  })
}
