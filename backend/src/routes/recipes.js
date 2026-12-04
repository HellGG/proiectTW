import { Router } from 'express'
import { parseId, validateRecipe } from '../validation.js'

const router = Router()

let recipes = [
  {
    id: 1,
    name: 'Carbonara Pasta',
    available: true,
    courseType: 'Main',
    menuCategory: 'Pasta',
  },
  {
    id: 2,
    name: 'Lamb Ribs with Citrus Glaze',
    available: false,
    courseType: 'Main',
    menuCategory: 'Grill',
  },
  {
    id: 3,
    name: 'Craft IPA Beer',
    available: true,
    courseType: 'Drink',
    menuCategory: 'Bar',
  },
]
let nextId = 4

function findRecipeIndex(req, res) {
  const id = parseId(req.params.id)
  if (id === null) {
    res.status(400).json({ error: 'Recipe id must be a positive integer.' })
    return -1
  }

  const index = recipes.findIndex((recipe) => recipe.id === id)
  if (index === -1) {
    res.status(404).json({ error: 'Recipe not found.' })
  }
  return index
}

router.get('/', (req, res) => {
  res.json(recipes)
})

router.get('/:id', (req, res) => {
  const index = findRecipeIndex(req, res)
  if (index === -1) return

  res.json(recipes[index])
})

router.post('/', (req, res) => {
  const { errors, data } = validateRecipe(req.body ?? {})
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(' ') })
  }

  const recipe = { id: nextId, ...data }
  nextId += 1
  recipes.push(recipe)
  res.status(201).json(recipe)
})

router.patch('/:id', (req, res) => {
  const index = findRecipeIndex(req, res)
  if (index === -1) return

  const { errors, data } = validateRecipe(req.body ?? {}, { partial: true })
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join(' ') })
  }

  recipes[index] = { ...recipes[index], ...data }
  res.json(recipes[index])
})

router.delete('/:id', (req, res) => {
  const index = findRecipeIndex(req, res)
  if (index === -1) return

  recipes.splice(index, 1)
  res.status(204).end()
})

export default router
