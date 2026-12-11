import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import RecipeForm from '../components/RecipeForm.jsx'
import {
  deleteRecipe,
  fetchCategories,
  fetchIngredients,
  fetchRecipe,
  updateRecipe,
} from '../api.js'
import { COURSE_LABELS, formatCurrency } from '../constants.js'
import styles from './RecipeDetailPage.module.css'

export default function RecipeDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [recipe, setRecipe] = useState(null)
  const [categories, setCategories] = useState([])
  const [ingredients, setIngredients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    let ignore = false
    Promise.all([fetchRecipe(id), fetchCategories(), fetchIngredients()])
      .then(([recipeData, categoryData, ingredientData]) => {
        if (!ignore) {
          setRecipe(recipeData)
          setCategories(categoryData)
          setIngredients(ingredientData)
          setError(null)
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [id])

  async function handleSave(changes) {
    const updated = await updateRecipe(recipe.id, changes)
    setRecipe(updated)
    setEditing(false)
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${recipe.name}"?`)) return

    try {
      await deleteRecipe(recipe.id)
      navigate('/')
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) {
    return (
      <p className="info" data-testid="loading">
        Se încarcă...
      </p>
    )
  }

  if (error && !recipe) {
    return (
      <section className="panel">
        <p className="error" data-testid="error">
          Rețeta nu a putut fi încărcată: {error}
        </p>
        <Link to="/">Înapoi la meniu</Link>
      </section>
    )
  }

  return (
    <section className={`panel ${styles.detail}`} data-testid="detail">
      <Link to="/" className={styles.back}>
        Înapoi la meniu
      </Link>
      {editing ? (
        <>
          <h2>Editează rețeta</h2>
          <RecipeForm
            key={recipe.id}
            categories={categories}
            ingredients={ingredients}
            initial={recipe}
            onSubmit={handleSave}
            submitLabel="Salvează"
            resetAfterSubmit={false}
            showAvailability
          />
          <button
            className={styles.cancel}
            type="button"
            onClick={() => setEditing(false)}
          >
            Renunță
          </button>
        </>
      ) : (
        <>
          <h2
            className={recipe.available ? undefined : styles.done}
            data-testid="detail-title"
          >
            {recipe.name}
          </h2>
          <dl className={styles.fields}>
            <dt>Tip preparat</dt>
            <dd>{COURSE_LABELS[recipe.courseType]}</dd>
            <dt>Categorie</dt>
            <dd>{recipe.menuCategory ?? 'Uncategorized'}</dd>
            <dt>Cost estimat per porție</dt>
            <dd>{formatCurrency(recipe.estimatedPortionCost)}</dd>
            <dt>Preț estimat</dt>
            <dd>{formatCurrency(recipe.recommendedPrice)}</dd>
            <dt>Ingrediente</dt>
            <dd>
              {recipe.ingredients.length > 0 ? (
                <ul className={styles.ingredientList}>
                  {recipe.ingredients.map((ingredient) => (
                    <li key={ingredient.ingredientId}>
                      {ingredient.name}: {ingredient.quantity} {ingredient.quantityUnit}
                      {' · '}
                      {formatCurrency(ingredient.lineCost)}
                    </li>
                  ))}
                </ul>
              ) : (
                <span>Costul folosește fallback-ul pe categorie; adaugă ingredientele la editare.</span>
              )}
            </dd>
            <dt>Food cost / marjă</dt>
            <dd>
              {`${recipe.targetFoodCostPercent}% / ${recipe.grossMarginPercent}%`}
              {' (estimare orientativă)'}
              {' (fără TVA)'}
            </dd>
            <dt>Status</dt>
            <dd>{recipe.available ? 'Disponibil' : 'Indisponibil'}</dd>
            <dt>Creat la</dt>
            <dd>{new Date(recipe.created_at).toLocaleString()}</dd>
            <dt>ID</dt>
            <dd>{recipe.id}</dd>
          </dl>
          {error && (
            <p className="error" data-testid="error">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <button
              className="btn"
              type="button"
              onClick={() => setEditing(true)}
              data-testid="detail-edit"
            >
              Editează
            </button>
            <button
              className="btn-danger"
              type="button"
              onClick={handleDelete}
              data-testid="detail-delete"
            >
              Șterge
            </button>
          </div>
        </>
      )}
    </section>
  )
}
