export const COURSE_TYPES = [
  { value: 'Main', label: 'Main course' },
  { value: 'Dessert', label: 'Dessert' },
  { value: 'Drink', label: 'Drink' },
]

export const COURSE_LABELS = Object.fromEntries(
  COURSE_TYPES.map((course) => [course.value, course.label.toUpperCase()])
)

export const formatCurrency = (amount) =>
  new Intl.NumberFormat('ro-RO', {
    style: 'currency',
    currency: 'RON',
  }).format(amount)
