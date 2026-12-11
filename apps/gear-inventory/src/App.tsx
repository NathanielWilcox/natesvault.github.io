import { useMemo, useState, type FormEvent } from 'react'
import {
  clearGearItems,
  readGearItems,
  writeGearItems,
  type GearItem,
} from './storage'
import { getPackingSuggestions, type PackingSuggestion } from './packingSuggestions'

const categories = ['Camping', 'Ren Faire', 'Kitchen', 'Other']
type ItemFilter = 'all' | 'to-pack' | 'packed'
type StorageFeedback = { kind: 'success' | 'error'; message: string }

export default function App() {
  const [initialRead] = useState(() => readGearItems(window.localStorage))
  const [items, setItems] = useState<GearItem[]>(() => initialRead.ok ? initialRead.items : [])
  const [canPersist, setCanPersist] = useState(initialRead.ok)
  const [storageFeedback, setStorageFeedback] = useState<StorageFeedback | null>(() => (
    initialRead.ok
      ? null
      : { kind: 'error' as const, message: `Saved gear could not be loaded: ${initialRead.message}` }
  ))
  const [itemName, setItemName] = useState('')
  const [category, setCategory] = useState(categories[0])
  const [itemFilter, setItemFilter] = useState<ItemFilter>('all')
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [editingCategory, setEditingCategory] = useState(categories[0])
  const [formMessage, setFormMessage] = useState('')
  const [tripDescription, setTripDescription] = useState('')
  const [suggestions, setSuggestions] = useState<PackingSuggestion[]>([])
  const [suggestionMode, setSuggestionMode] = useState<'browser-ai' | 'fallback' | null>(null)
  const [suggestionStatus, setSuggestionStatus] = useState('')

  const packedCount = items.filter((item) => item.packed).length
  const visibleItems = useMemo(
    () => items.filter((item) => {
      if (itemFilter === 'to-pack') return !item.packed
      if (itemFilter === 'packed') return item.packed
      return true
    }),
    [itemFilter, items],
  )

  function commitItems(nextItems: GearItem[]) {
    setItems(nextItems)

    if (!canPersist) {
      setStorageFeedback({
        kind: 'error',
        message: 'Changes are only saved for this session. Clear saved data to enable local saving.',
      })
      return
    }

    const storageError = writeGearItems(window.localStorage, nextItems)
    setStorageFeedback(storageError
      ? { kind: 'error', message: `Changes could not be saved: ${storageError}` }
      : { kind: 'success', message: 'Saved on this device.' })
  }

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = itemName.trim()
    if (!name) {
      setFormMessage('Enter an item name before adding it.')
      return
    }

    commitItems([
      ...items,
      { id: crypto.randomUUID(), name, category, packed: false },
    ])
    setItemName('')
    setFormMessage('')
  }

  function beginEdit(item: GearItem) {
    setEditingItemId(item.id)
    setEditingName(item.name)
    setEditingCategory(item.category)
    setFormMessage('')
  }

  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = editingName.trim()
    if (!name) {
      setFormMessage('An item name cannot be empty.')
      return
    }

    commitItems(items.map((item) => item.id === editingItemId
      ? { ...item, name, category: editingCategory }
      : item))
    setEditingItemId(null)
    setFormMessage('')
  }

  function togglePacked(itemId: string) {
    commitItems(items.map((item) => item.id === itemId
      ? { ...item, packed: !item.packed }
      : item))
  }

  function removeItem(itemId: string) {
    commitItems(items.filter((item) => item.id !== itemId))
  }

  function startFresh() {
    const storageError = clearGearItems(window.localStorage)
    if (storageError) {
      setStorageFeedback({ kind: 'error', message: `Saved data could not be cleared: ${storageError}` })
      return
    }

    setItems([])
    setCanPersist(true)
    setStorageFeedback({ kind: 'success', message: 'Saved data cleared. Your new list will save on this device.' })
  }

  async function suggestPackingItems() {
    setSuggestionStatus('Checking packing suggestions…')
    const result = await getPackingSuggestions(items, tripDescription)
    setSuggestions(result.suggestions)
    setSuggestionMode(result.mode)
    setSuggestionStatus(result.mode === 'browser-ai'
      ? 'Suggestions from your browser’s on-device AI.'
      : 'Suggestions from the built-in fallback. No AI connection is needed.')
  }

  function addSuggestedItem(suggestion: PackingSuggestion) {
    if (items.some((item) => item.name.trim().toLowerCase() === suggestion.name.toLowerCase())) {
      return
    }

    commitItems([
      ...items,
      { id: crypto.randomUUID(), name: suggestion.name, category: suggestion.category, packed: false },
    ])
  }

  const emptyMessage = itemFilter === 'packed'
    ? 'Nothing is packed yet. Check an item off when it is ready.'
    : itemFilter === 'to-pack'
      ? 'Everything is packed. Your list is ready.'
      : 'Add your first piece of gear to start a packing list.'

  return (
    <main className="gear-shell">
      <header className="gear-header">
        <a className="gear-brand" href="./" aria-label="Field Kit home">
          <span className="gear-brand-mark" aria-hidden="true">F</span>
          <span>FIELD KIT</span>
        </a>
        <span className="gear-local-label"><span aria-hidden="true" /> SAVED ON THIS DEVICE</span>
      </header>

      <section className="gear-hero">
        <p className="gear-eyebrow">REN FAIRE · CAMPING · WEEKENDS OUT</p>
        <h1>Gear, ready when you are.</h1>
        <p>Keep the essentials together, then check them off as they make it into your pack.</p>
      </section>

      {storageFeedback && (
        <div className={`gear-storage-message ${storageFeedback.kind === 'error' ? 'is-error' : ''}`}
          role={storageFeedback.kind === 'error' ? 'alert' : 'status'}
        >
          <p>{storageFeedback.message}</p>
          {!canPersist && (
            <button className="gear-text-button" onClick={startFresh} type="button">
              Clear saved data and start fresh
            </button>
          )}
        </div>
      )}

      <section className="gear-overview" aria-label="Packing progress">
        <div className="gear-stat">
          <span className="gear-stat-value">{items.length}</span>
          <span className="gear-stat-label">Items tracked</span>
        </div>
        <div className="gear-stat">
          <span className="gear-stat-value">{packedCount}</span>
          <span className="gear-stat-label">Packed</span>
        </div>
        <div className="gear-progress" aria-label={`${items.length - packedCount} items left to pack`}>
          <div className="gear-progress-track">
            <span style={{ width: `${items.length ? (packedCount / items.length) * 100 : 0}%` }} />
          </div>
          <span>{items.length - packedCount} left to pack</span>
        </div>
      </section>

      <div className="gear-content">
        <section className="gear-add-panel" aria-labelledby="add-heading">
          <p className="gear-eyebrow">BUILD YOUR KIT</p>
          <h2 id="add-heading">Add an item</h2>
          <form onSubmit={addItem}>
            <label htmlFor="item-name">Item name</label>
            <input
              autoComplete="off"
              id="item-name"
              maxLength={70}
              onChange={(event) => setItemName(event.target.value)}
              placeholder="Tent, staff, air fryer…"
              value={itemName}
            />
            <label htmlFor="item-category">Category</label>
            <select id="item-category" onChange={(event) => setCategory(event.target.value)} value={category}>
              {categories.map((itemCategory) => <option key={itemCategory}>{itemCategory}</option>)}
            </select>
            {formMessage && <p className="gear-form-message" role="alert">{formMessage}</p>}
            <button className="gear-button gear-button-primary" type="submit">Add to inventory</button>
          </form>
          <p className="gear-privacy-note">Your list stays in this browser. No account or network connection needed.</p>
          <section className="gear-suggestions" aria-labelledby="suggestions-heading">
            <p className="gear-eyebrow">OPTIONAL AI</p>
            <h3 id="suggestions-heading">Plan a trip</h3>
            <label htmlFor="trip-description">Trip or activity</label>
            <textarea
              id="trip-description"
              maxLength={300}
              onChange={(event) => setTripDescription(event.target.value)}
              placeholder="Rainy camping weekend, a cold hike, Ren Faire…"
              rows={3}
              value={tripDescription}
            />
            <button
              className="gear-button gear-button-quiet"
              disabled={suggestionStatus === 'Checking packing suggestions…'}
              onClick={suggestPackingItems}
              type="button"
            >
              {suggestionStatus === 'Checking packing suggestions…' ? 'Checking…' : 'Suggest items'}
            </button>
            {suggestionStatus && <p className="gear-suggestion-status" role="status">{suggestionStatus}</p>}
            {suggestions.length > 0 && (
              <ul className="gear-suggestion-list">
                {suggestions.map((suggestion) => (
                  <li key={suggestion.name}>
                    <div>
                      <strong>{suggestion.name}</strong>
                      <span>{suggestion.category}</span>
                      <p>{suggestion.reason}</p>
                    </div>
                    <button
                      className="gear-mini-button"
                      onClick={() => addSuggestedItem(suggestion)}
                      type="button"
                    >
                      Add
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {suggestionMode && (
              <p className="gear-privacy-note">
                Browser AI can run without sending this inventory to an online service. AI availability depends on the browser.
              </p>
            )}
          </section>
        </section>

        <section className="gear-list-panel" aria-labelledby="inventory-heading">
          <div className="gear-list-heading">
            <div>
              <p className="gear-eyebrow">YOUR COLLECTION</p>
              <h2 id="inventory-heading">Inventory <span>{items.length}</span></h2>
            </div>
            <div className="gear-filters" aria-label="Filter inventory">
              {([
                ['all', 'All'],
                ['to-pack', 'To pack'],
                ['packed', 'Packed'],
              ] as const).map(([filter, label]) => (
                <button
                  aria-pressed={itemFilter === filter}
                  className={itemFilter === filter ? 'is-active' : ''}
                  key={filter}
                  onClick={() => setItemFilter(filter)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {visibleItems.length === 0 ? (
            <div className="gear-empty-state">
              <span aria-hidden="true">✳</span>
              <p>{emptyMessage}</p>
            </div>
          ) : (
            <ul className="gear-item-list">
              {visibleItems.map((item) => (
                <li className={`gear-item${item.packed ? ' is-packed' : ''}`} key={item.id}>
                  {editingItemId === item.id ? (
                    <form className="gear-edit-form" onSubmit={saveEdit}>
                      <input
                        aria-label="Edit item name"
                        autoFocus
                        maxLength={70}
                        onChange={(event) => setEditingName(event.target.value)}
                        value={editingName}
                      />
                      <select
                        aria-label="Edit item category"
                        onChange={(event) => setEditingCategory(event.target.value)}
                        value={editingCategory}
                      >
                        {categories.map((itemCategory) => <option key={itemCategory}>{itemCategory}</option>)}
                      </select>
                      <div className="gear-item-actions">
                        <button className="gear-mini-button" type="submit">Save</button>
                        <button className="gear-mini-button" onClick={() => setEditingItemId(null)} type="button">
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <label className="gear-item-check">
                        <input
                          checked={item.packed}
                          onChange={() => togglePacked(item.id)}
                          type="checkbox"
                        />
                        <span className="gear-check-mark" aria-hidden="true" />
                        <span className="gear-item-copy">
                          <span className="gear-item-name">{item.name}</span>
                          <span className="gear-item-category">{item.category}</span>
                        </span>
                      </label>
                      <div className="gear-item-actions">
                        <button className="gear-mini-button" onClick={() => beginEdit(item)} type="button">
                          Edit
                        </button>
                        <button className="gear-mini-button gear-remove-button" onClick={() => removeItem(item.id)} type="button">
                          Remove
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <footer className="gear-footer">
        <span>FIELD KIT <span aria-hidden="true">·</span> A SMALL TOOL FOR THE NEXT ADVENTURE</span>
        <span>Items are stored locally in your browser.</span>
      </footer>
    </main>
  )
}
