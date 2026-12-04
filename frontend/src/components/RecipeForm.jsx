import { useState } from 'react'
import { COURSE_TYPES } from '../constants.js'
import styles from './RecipeForm.module.css'

const NAME_MAX = 100
const EMPTY_RECIPE = {
  name: '',
  courseType: 'Main',
  category_id: null,
  portionCost: null,
  available: true,
}

export default function RecipeForm({
  categories = [],
  initial = EMPTY_RECIPE,
  onSubmit,
  submitLabel = 'Add recipe',
  resetAfterSubmit = true,
  showAvailability = false,
}) {
  const [name, setName] = useState(initial.name)
  const [courseType, setCourseType] = useState(initial.courseType)
  const [categoryId, setCategoryId] = useState(initial.category_id)
  const [portionCost, setPortionCost] = useState(
    initial.portionCost == null ? '' : String(initial.portionCost)
  )
  const [available, setAvailable] = useState(initial.available ?? true)
  const [error, setError] = useState('')
  const [invalidField, setInvalidField] = useState(null)
  const [submitting, setSubmitting] = useState(false)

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
    if (portionCost !== '') {
      const amount = Number(portionCost)
      if (!Number.isFinite(amount) || amount <= 0 || amount > 99999999.99) {
        setInvalidField('portionCost')
        return 'The portion cost must be greater than 0 and no more than 99,999,999.99 RON.'
      }
      if (Number(amount.toFixed(2)) !== amount) {
        setInvalidField('portionCost')
        return 'The portion cost can have at most 2 decimal places.'
      }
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
        portionCost: portionCost === '' ? null : Number(portionCost),
      })
      if (resetAfterSubmit) {
        setName(EMPTY_RECIPE.name)
        setCourseType(EMPTY_RECIPE.courseType)
        setCategoryId(EMPTY_RECIPE.category_id)
        setPortionCost('')
        setAvailable(EMPTY_RECIPE.available)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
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

      <label>
        Portion cost (RON, excluding VAT)
        <input
          type="number"
          value={portionCost}
          onChange={(event) => setPortionCost(event.target.value)}
          min="0.01"
          max="99999999.99"
          step="0.01"
          placeholder="Ex: 18.50"
          aria-invalid={invalidField === 'portionCost'}
          data-testid="form-portionCost"
        />
      </label>

      <p className={styles.hint}>
        The suggested menu price targets 30% food cost: portion cost ÷ 0.30.
      </p>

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
