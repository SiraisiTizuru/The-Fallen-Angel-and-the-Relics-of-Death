'use strict';

function mountAdventureInventory(inventory, { canEquip, canUse, equip, use }) {
  const { items, starterWeapon } = AdventureContent;
  const dialog = document.getElementById('adventure-inventory');
  const slots = document.getElementById('inventory-slots');
  const equipped = document.getElementById('inventory-equipped');
  const name = document.getElementById('inventory-item-name');
  const detail = document.getElementById('inventory-item-detail');
  const button = document.getElementById('inventory-item-action');
  const slotCount = 8;
  const countOf = id => AdventureProgress.countItem(inventory, id);
  function equippedDef() {
    const item = inventory.items.find(entry => entry.uid === inventory.slots.weapon);
    return items[item?.def]?.kind === 'weapon' ? item.def : starterWeapon;
  }
  let selected = equippedDef();

  function updateDetail() {
    const wornDef = equippedDef();
    const item = items[selected];
    const worn = selected === wornDef;
    const weapon = items[wornDef];
    equipped.textContent = '当前武器　' + weapon.name + ' · 普攻伤害 ' + weapon.attack;
    name.textContent = item.name;
    if (item.kind === 'weapon') {
      const safe = canEquip();
      detail.textContent = '武器 · 普攻伤害 ' + item.attack + (!safe && !worn ? ' · 离开敌人附近后可装备' : '');
      button.textContent = worn ? '已装备' : '装备';
      button.disabled = worn || !safe;
    } else {
      const usable = canUse();
      detail.textContent = '药水 · 回复 ' + item.heal + ' 点生命' + (usable ? '' : ' · 生命已满');
      button.textContent = '使用';
      button.disabled = !usable;
    }
    for (const slot of slots.querySelectorAll('button')) {
      const isWorn = slot.dataset.item === wornDef;
      slot.setAttribute('aria-pressed', String(slot.dataset.item === selected));
      slot.classList.toggle('inventory-slot--equipped', isWorn);
      slot.setAttribute('aria-label', slot.title + (isWorn ? '，已装备' : ''));
    }
  }

  function render() {
    if (!countOf(selected)) selected = equippedDef();
    const owned = Object.entries(items).filter(([id]) => countOf(id) > 0);
    slots.replaceChildren();
    for (const [id, item] of owned) {
      const count = countOf(id);
      const cell = document.createElement('li');
      const slot = document.createElement('button');
      const glyph = document.createElement('span');
      glyph.textContent = item.glyph;
      slot.type = 'button';
      slot.className = 'inventory-slot';
      slot.dataset.item = id;
      slot.dataset.kind = item.kind;
      slot.title = item.name + (item.stack > 1 ? ' ×' + count : '');
      slot.append(glyph);
      if (item.stack > 1) {
        const quantity = document.createElement('span');
        quantity.className = 'inventory-quantity';
        quantity.textContent = count;
        slot.append(quantity);
      }
      slot.addEventListener('click', () => { selected = id; updateDetail(); });
      cell.append(slot);
      slots.append(cell);
    }
    for (let i = owned.length; i < slotCount; i++) {
      const cell = document.createElement('li');
      cell.className = 'inventory-slot inventory-slot--empty';
      cell.setAttribute('aria-hidden', 'true');
      slots.append(cell);
    }
    updateDetail();
  }

  button.addEventListener('click', () => {
    if (items[selected].kind === 'potion') {
      if (canUse()) {
        dialog.close();
        use();
      }
    } else if (canEquip()) {
      equip(selected);
      updateDetail();
      slots.querySelector('[aria-pressed="true"]')?.focus();
    }
  });

  return {
    get open() { return dialog.open; },
    show() {
      render();
      dialog.showModal();
      slots.querySelector('[aria-pressed="true"]')?.focus();
    },
    close() { dialog.close(); },
  };
}
