// Inventory item definitions, custom SVG icon artwork, and strip management.

export const ITEM_CATALOG = {
  brass_key: {
    id: 'brass_key',
    name: 'Brass Key',
    shortName: 'Brass Key',
    hint: 'A small ornate key from Postman Chen’s clock-post mailbox.',
    svg: `<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">
      <circle cx="20" cy="24" r="11" fill="none" stroke="#f0c365" stroke-width="5"/>
      <circle cx="20" cy="24" r="4" fill="#d99a38"/>
      <path d="M29 27 L54 44 M44 37 L40 44 M51 42 L47 49" stroke="#f5d27d" stroke-width="5" stroke-linecap="round"/>
      <circle cx="17" cy="20" r="2.2" fill="#fff2c2"/>
    </svg>`,
  },
  tea_canister: {
    id: 'tea_canister',
    name: 'Tea Canister',
    shortName: 'Tea Canister',
    hint: 'A jade-glazed canister filled with shimmering Moonlight Oil.',
    svg: `<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">
      <rect x="18" y="18" width="28" height="34" rx="6" fill="#4f9d8c" stroke="#9be3cd" stroke-width="2.5"/>
      <rect x="22" y="11" width="20" height="8" rx="3" fill="#d8aa4d" stroke="#ffe194" stroke-width="2"/>
      <path d="M23 30 Q32 24 41 30 Q32 37 23 30 Z" fill="#f7e39c" opacity="0.9"/>
      <circle cx="32" cy="39" r="3.5" fill="#fff4c4"/>
    </svg>`,
  },
  storm_matches: {
    id: 'storm_matches',
    name: 'Storm Matches',
    shortName: 'Matches',
    hint: 'Dry wax-tipped matches kept inside the teahouse cabinet.',
    svg: `<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">
      <rect x="16" y="24" width="32" height="26" rx="4" fill="#a8563c" stroke="#e9a273" stroke-width="2.5"/>
      <rect x="21" y="30" width="22" height="14" rx="2" fill="#f2d39c"/>
      <path d="M28 24 L24 12 M34 24 L34 10 M40 24 L43 13" stroke="#e8c38e" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="24" cy="11" r="3.5" fill="#e54d38"/>
      <circle cx="34" cy="9" r="3.8" fill="#ff7838"/>
      <circle cx="43" cy="12" r="3.5" fill="#e54d38"/>
    </svg>`,
  },
};

export class InventoryController {
  constructor(state, stripEl, onSelectChange) {
    this.state = state;
    this.stripEl = stripEl;
    this.onSelectChange = onSelectChange;
    this.maxSlots = 3;
    this.render();
  }

  has(itemId) {
    return this.state.inventory.includes(itemId);
  }

  add(itemId) {
    if (!ITEM_CATALOG[itemId] || this.has(itemId)) return false;
    this.state.inventory.push(itemId);
    this.render();
    return true;
  }

  remove(itemId) {
    const idx = this.state.inventory.indexOf(itemId);
    if (idx === -1) return false;
    this.state.inventory.splice(idx, 1);
    if (this.state.selectedItemId === itemId) {
      this.state.selectedItemId = null;
    }
    this.render();
    if (this.onSelectChange) this.onSelectChange(this.state.selectedItemId);
    return true;
  }

  select(itemId) {
    if (itemId && !this.has(itemId)) return;
    this.state.selectedItemId = this.state.selectedItemId === itemId ? null : itemId;
    this.render();
    if (this.onSelectChange) this.onSelectChange(this.state.selectedItemId);
  }

  selectBySlotIndex(index) {
    const itemId = this.state.inventory[index];
    if (itemId) {
      this.select(itemId);
    } else {
      this.select(null);
    }
  }

  clearSelection() {
    if (this.state.selectedItemId !== null) {
      this.state.selectedItemId = null;
      this.render();
      if (this.onSelectChange) this.onSelectChange(null);
    }
  }

  getSelectedItem() {
    return this.state.selectedItemId ? ITEM_CATALOG[this.state.selectedItemId] : null;
  }

  render() {
    this.stripEl.innerHTML = '';
    for (let i = 0; i < this.maxSlots; i += 1) {
      const itemId = this.state.inventory[i];
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'inv-slot';
      slot.dataset.slotIndex = String(i);

      const numBadge = document.createElement('span');
      numBadge.className = 'inv-key';
      numBadge.textContent = String(i + 1);
      slot.appendChild(numBadge);

      if (itemId && ITEM_CATALOG[itemId]) {
        const item = ITEM_CATALOG[itemId];
        slot.classList.add('has-item');
        slot.dataset.itemId = item.id;
        slot.title = `${item.name} — ${item.hint}`;
        slot.setAttribute('aria-label', `${item.name}: ${item.hint}`);
        if (this.state.selectedItemId === item.id) {
          slot.classList.add('is-selected');
        }

        const iconWrap = document.createElement('span');
        iconWrap.className = 'inv-icon';
        iconWrap.innerHTML = item.svg;
        slot.appendChild(iconWrap);

        const label = document.createElement('span');
        label.className = 'inv-label';
        label.textContent = item.shortName;
        slot.appendChild(label);

        slot.addEventListener('click', (e) => {
          e.stopPropagation();
          this.select(item.id);
        });
      } else {
        slot.classList.add('is-empty');
        slot.disabled = true;
        slot.setAttribute('aria-label', `Empty pocket ${i + 1}`);
        const emptyLabel = document.createElement('span');
        emptyLabel.className = 'inv-empty-label';
        emptyLabel.textContent = 'Empty';
        slot.appendChild(emptyLabel);
      }

      this.stripEl.appendChild(slot);
    }
  }
}
