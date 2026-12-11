import { useState } from 'react'
import { COURSE_TYPES, formatCurrency } from '../constants.js'
import styles from './RecipeForm.module.css'

const NAME_MAX = 100
const EMPTY_RECIPE = {
  name: '',
  courseType: 'Main',
  category_id: null,
  available: true,
  ingredients: [],
}

export default function RecipeForm({
  categories = [],
  ingredients = [],
  initial = EMPTY_RECIPE,
  onSubmit,
  submitLabel = 'Add recipe',
  resetAfterSubmit = true,
  showAvailability = false,
}) {
  const [name, setName] = useState(initial.name)
  const [courseType, setCourseType] = useState(initial.courseType)
  const [categoryId, setCategoryId] = useState(initial.category_id)
  const [recipeIngredients, setRecipeIngredients] = useState(() =>
    (initial.ingredients ?? []).map((ingredient) => ({
      ingredientId: String(ingredient.ingredientId),
      quantity: String(ingredient.quantity),
    }))
  )
  const [available, setAvailable] = useState(initial.available ?? true)
  const [error, setError] = useState('')
  const [invalidField, setInvalidField] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const estimate = calculateEstimate(recipeIngredients, ingredients)

  function validate() {
    const trimmedName = name.trim()
    if (trimmedName === '') {
      setInvalidField('name')
      return 'The recipe name is required.'
    }
    if (trimmedName.length > NAME_MAX) {
      setInvalidField('name')
      return `The recipe name must have at most ${NAME_MAX} characters.`
    }
    if (recipeIngredients.length === 0) {
      return 'Adaugă cel puțin un ingredient pentru calculul costului.'
    }
    if (recipeIngredients.some((ingredient) => {
      const quantity = Number(ingredient.quantity)
      return (
        !ingredients.some((item) => item.id === Number(ingredient.ingredientId)) ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        Number(quantity.toFixed(3)) !== quantity
      )
    })) {
      return 'Selectează ingredientele și introdu cantități pozitive (maximum 3 zecimale).'
    }
    setInvalidField(null)
    return ''
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const message = validate()
    if (message) {
      setError(message)
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await onSubmit({
        name: name.trim(),
        available,
        courseType,
        category_id: categoryId,
        ingredients: recipeIngredients.map((ingredient) => ({
          ingredientId: Number(ingredient.ingredientId),
          quantity: Number(ingredient.quantity),
        })),
      })
      if (resetAfterSubmit) {
        setName(EMPTY_RECIPE.name)
        setCourseType(EMPTY_RECIPE.courseType)
        setCategoryId(EMPTY_RECIPE.category_id)
        setRecipeIngredients([])
        setAvailable(EMPTY_RECIPE.available)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  function addIngredient() {
    const hasUnusedIngredient = ingredients.some(
      (ingredient) => !recipeIngredients.some(
        (selected) => Number(selected.ingredientId) === ingredient.id
      )
    )
    if (hasUnusedIngredient) {
      setRecipeIngredients((current) => [
        ...current,
        { ingredientId: '', quantity: '' },
      ])
    }
  }

  function updateRecipeIngredient(index, changes) {
    setRecipeIngredients((current) =>
      current.map((ingredient, ingredientIndex) =>
        ingredientIndex === index ? { ...ingredient, ...changes } : ingredient
      )
    )
  }

  function removeIngredient(index) {
    setRecipeIngredients((current) =>
      current.filter((_, ingredientIndex) => ingredientIndex !== index)
    )
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      data-testid="form"
    >
      <label>
        Recipe name
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ex: Truffle risotto"
          maxLength={NAME_MAX}
          aria-invalid={invalidField === 'name'}
          data-testid="form-title"
        />
      </label>

      <label>
        Course type
        <select
          value={courseType}
          onChange={(event) => setCourseType(event.target.value)}
          data-testid="form-courseType"
        >
          {COURSE_TYPES.map((course) => (
            <option key={course.value} value={course.value}>
              {course.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Menu category
        <select
          value={categoryId ?? ''}
          onChange={(event) =>
            setCategoryId(event.target.value === '' ? null : Number(event.target.value))
          }
          data-testid="form-category_id"
        >
          <option value="">Uncategorized</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>

      <section className={styles.ingredients} aria-labelledby="ingredients-heading">
        <h3 id="ingredients-heading">Materii prime per porție</h3>
        <p className={styles.hint}>
          Alege ingredientele și cantitățile. Prețurile de achiziție se gestionează din pagina Ingrediente.
        </p>
        {recipeIngredients.map((ingredient, index) => {
          const selectedIngredient = ingredients.find(
            (item) => item.id === Number(ingredient.ingredientId)
          )
          return (
            <fieldset className={styles.ingredientRow} key={index}>
              <legend>Ingredient {index + 1}</legend>
              <label>
                Ingredient
                <select
                  value={ingredient.ingredientId}
                  onChange={(event) =>
                    updateRecipeIngredient(index, {
                      ingredientId: event.target.value,
                    })
                  }
                  data-testid={`form-ingredient-${index}`}
                >
                  <option value="">Alege ingredientul</option>
                  {ingredients.map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                      disabled={recipeIngredients.some(
                        (selected, selectedIndex) =>
                          selectedIndex !== index &&
                          Number(selected.ingredientId) === item.id
                      )}
                    >
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Cantitate ({selectedIngredient?.quantityUnit ?? 'g'})
                <input
                  type="number"
                  value={ingredient.quantity}
                  onChange={(event) =>
                    updateRecipeIngredient(index, { quantity: event.target.value })
                  }
                  min="0.001"
                  step="0.001"
                  data-testid={`form-ingredient-quantity-${index}`}
                />
              </label>
              {selectedIngredient && (
                <p className={styles.ingredientPrice}>
                  Preț catalog: {formatCurrency(selectedIngredient.purchasePrice)} / {selectedIngredient.purchaseUnit}
                </p>
              )}
              <button
                type="button"
                className={styles.removeIngredient}
                onClick={() => removeIngredient(index)}
              >
                Elimină
              </button>
            </fieldset>
          )
        })}
        <button
          type="button"
          className={styles.addIngredient}
          onClick={addIngredient}
          disabled={recipeIngredients.length >= ingredients.length}
          data-testid="form-add-ingredient"
        >
          Adaugă ingredient
        </button>
        {estimate && (
          <p className={styles.estimate} data-testid="form-estimate" aria-live="polite">
            Cost materii prime: <strong>{formatCurrency(estimate.portionCost)}</strong>
            {' · '}
            Preț recomandat: <strong>{formatCurrency(estimate.recommendedPrice)}</strong>
            {' (fără TVA)'}
          </p>
        )}
      </section>

      {showAvailability && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={available}
            onChange={(event) => setAvailable(event.target.checked)}
            data-testid="form-available"
          />
          Available
        </label>
      )}

      {error && (
        <p className="error" data-testid="form-error">
          {error}
        </p>
      )}

      <button type="submit" disabled={submitting} data-testid="form-submit">
        {submitting ? 'Saving...' : submitLabel}
      </button>
    </form>
  )
}

function calculateEstimate(recipeIngredients, catalog) {
  if (recipeIngredients.length === 0) return null

  let totalCost = 0
  for (const recipeIngredient of recipeIngredients) {
    const ingredient = catalog.find(
      (item) => item.id === Number(recipeIngredient.ingredientId)
    )
    const quantity = Number(recipeIngredient.quantity)
    if (!ingredient || !Number.isFinite(quantity) || quantity <= 0) return null
    const divisor = ingredient.measureType === 'piece' ? 1 : 1000
    totalCost += quantity * ingredient.purchasePrice / divisor
  }

  const costCents = Math.round(totalCost * 100)
  const priceCents = Math.round((costCents * 100) / 30)
  return {
    portionCost: costCents / 100,
    recommendedPrice: priceCents / 100,
  }
}
