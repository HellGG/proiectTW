import { useEffect, useState } from 'react'
import { createIngredient, fetchIngredients, updateIngredient } from '../api.js'
import { formatCurrency } from '../constants.js'
import styles from './IngredientsPage.module.css'

const MEASURE_TYPES = [
  { value: 'mass', label: 'Greutate', purchaseUnit: 'kg' },
  { value: 'volume', label: 'Volum', purchaseUnit: 'l' },
  { value: 'piece', label: 'Bucată', purchaseUnit: 'buc.' },
]

const EMPTY_INGREDIENT = { name: '', measureType: 'mass', purchasePrice: '' }

export default function IngredientsPage() {
  const [ingredients, setIngredients] = useState([])
  const [prices, setPrices] = useState({})
  const [newIngredient, setNewIngredient] = useState(EMPTY_INGREDIENT)
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [savingNew, setSavingNew] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let ignore = false
    fetchIngredients()
      .then((data) => {
        if (!ignore) {
          setIngredients(data)
          setPrices(Object.fromEntries(
            data.map((ingredient) => [ingredient.id, String(ingredient.purchasePrice)])
          ))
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
  }, [])

  async function handlePriceSave(ingredient) {
    setError('')
    setNotice('')
    setSavingId(ingredient.id)
    try {
      const updated = await updateIngredient(ingredient.id, {
        purchasePrice: Number(prices[ingredient.id]),
      })
      setIngredients((current) =>
        current.map((item) => item.id === updated.id ? updated : item)
      )
      setPrices((current) => ({ ...current, [updated.id]: String(updated.purchasePrice) }))
      setNotice(`Prețul pentru ${updated.name} a fost actualizat.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  async function handleAdd(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSavingNew(true)
    try {
      const created = await createIngredient({
        ...newIngredient,
        purchasePrice: Number(newIngredient.purchasePrice),
      })
      setIngredients((current) =>
        [...current, created].sort((a, b) => a.name.localeCompare(b.name))
      )
      setPrices((current) => ({ ...current, [created.id]: String(created.purchasePrice) }))
      setNewIngredient(EMPTY_INGREDIENT)
      setNotice(`Ingredientul ${created.name} a fost adăugat.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingNew(false)
    }
  }

  return (
    <div className={styles.page}>
      <section className="panel">
        <h2>Catalog ingrediente</h2>
        <p className={styles.intro}>
          Actualizează prețurile de achiziție conform furnizorilor tăi. Ingredientele și cantitățile din rețete determină costul porției și prețul recomandat.
        </p>
        <p className={styles.caveat}>
          Prețurile inițiale sunt valori orientative, nu oferte verificate de la furnizori.
        </p>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className={styles.notice} role="status">{notice}</p>}

        {loading ? (
          <p className="info">Se încarcă ingredientele...</p>
        ) : ingredients.length === 0 ? (
          <p className="info">Catalogul este gol. Adaugă primul ingredient mai jos.</p>
        ) : (
          <div className={styles.list}>
            {ingredients.map((ingredient) => (
              <form
                className={styles.ingredient}
                key={ingredient.id}
                onSubmit={(event) => {
                  event.preventDefault()
                  handlePriceSave(ingredient)
                }}
              >
                <div>
                  <strong>{ingredient.name}</strong>
                  <small>
                    Preț per {ingredient.purchaseUnit} · rețetele folosesc {ingredient.quantityUnit}
                  </small>
                </div>
                <label>
                  Preț de achiziție
                  <span className={styles.priceInput}>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={prices[ingredient.id] ?? ''}
                      onChange={(event) =>
                        setPrices((current) => ({
                          ...current,
                          [ingredient.id]: event.target.value,
                        }))
                      }
                      aria-label={`Preț de achiziție pentru ${ingredient.name}`}
                    />
                    <span>RON / {ingredient.purchaseUnit}</span>
                  </span>
                </label>
                <div className={styles.rowActions}>
                  <span className={styles.currentPrice}>
                    Curent: {formatCurrency(ingredient.purchasePrice)}
                  </span>
                  <button type="submit" disabled={savingId === ingredient.id}>
                    {savingId === ingredient.id ? 'Se salvează...' : 'Actualizează'}
                  </button>
                </div>
              </form>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Adaugă ingredient</h2>
        <form className={styles.addForm} onSubmit={handleAdd}>
          <label>
            Denumire
            <input
              type="text"
              maxLength="100"
              required
              value={newIngredient.name}
              onChange={(event) =>
                setNewIngredient((current) => ({ ...current, name: event.target.value }))
              }
            />
          </label>
          <label>
            Tip de măsură
            <select
              value={newIngredient.measureType}
              onChange={(event) =>
                setNewIngredient((current) => ({
                  ...current,
                  measureType: event.target.value,
                }))
              }
            >
              {MEASURE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label} (preț per {type.purchaseUnit})
                </option>
              ))}
            </select>
          </label>
          <label>
            Preț de achiziție (RON / {purchaseUnitFor(newIngredient.measureType)})
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={newIngredient.purchasePrice}
              onChange={(event) =>
                setNewIngredient((current) => ({
                  ...current,
                  purchasePrice: event.target.value,
                }))
              }
            />
          </label>
          <button type="submit" disabled={savingNew}>
            {savingNew ? 'Se adaugă...' : 'Adaugă ingredient'}
          </button>
        </form>
      </section>
    </div>
  )
}

function purchaseUnitFor(measureType) {
  return MEASURE_TYPES.find((type) => type.value === measureType)?.purchaseUnit ?? 'kg'
}
