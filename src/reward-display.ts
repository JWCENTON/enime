import * as THREE from 'three';
import { category, rewardPresentation, type Reward } from './progression';
function rewardColor(r: Reward) {
  const kind = category(r);
  if (r === 'repair' || r === 'health') return 0x45d98b;
  if (r === 'armor') return 0x8eabc0;
  return kind === 'weapon' ? 0xff9a32 : kind === 'defense' ? 0x4abaff : 0xb76cf4;
}
export function rewardModel(r: Reward) {
  const group = new THREE.Group(),
    kind = category(r);
  const color = rewardColor(r);
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.28 }),
    dark = new THREE.MeshStandardMaterial({ color: 0x233141, metalness: 0.65, roughness: 0.45 });
  function box(x: number, y: number, z: number, w: number, h: number, d: number, m = mat) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    group.add(o);
  }
  if (r === 'health' || r === 'repair') {
    box(0, 0, 0, 0.65, 0.22, 0.18);
    box(0, 0, 0, 0.22, 0.65, 0.18);
  } else if (r === 'armor' || r === 'tactical') {
    box(0, 0, 0, 0.5, 0.5, 0.22);
    box(-0.28, 0.19, 0, 0.21, 0.23, 0.22, dark);
    box(0.28, 0.19, 0, 0.21, 0.23, 0.22, dark);
    for (let i = 0; i < 3; i++) box(0, -0.17 + i * 0.15, 0.15, 0.4, 0.09, 0.08, dark);
  } else if (r === 'explosive' || r === 'pierce') {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.46, 12), dark);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 12), mat);
    tip.position.y = 0.35;
    group.add(shell, tip);
    box(0, -0.15, 0, 0.28, 0.07, 0.28);
  } else if (kind === 'weapon') {
    const barrels = r === 'double' ? 2 : r === 'triple' ? 3 : 1;
    for (let i = 0; i < barrels; i++) {
      const z = (i - (barrels - 1) / 2) * 0.37;
      box(0, 0.1, z, 0.55, 0.21, 0.21);
      box(0.31, 0.1, z, 0.26, 0.12, 0.14, dark);
      box(-0.15, -0.12, z, 0.16, 0.34, 0.19, dark);
      box(0.04, 0.24, z, 0.2, 0.07, 0.12, dark);
    }
  } else if (r === 'shield') {
    const shape = new THREE.Shape();
    shape.moveTo(-0.3, 0.32);
    shape.lineTo(0.3, 0.32);
    shape.lineTo(0.25, -0.08);
    shape.lineTo(0, -0.37);
    shape.lineTo(-0.25, -0.08);
    shape.closePath();
    group.add(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.13,
          bevelThickness: 0.025,
          bevelSize: 0.025,
          bevelSegments: 2,
        }),
        mat,
      ),
    );
    box(0, 0, 0.16, 0.09, 0.4, 0.06, dark);
  } else {
    box(0, 0, 0, 0.45, 0.45, 0.24);
    for (let i = 0; i < 4; i++) {
      box(-0.29, -0.16 + i * 0.11, 0, 0.13, 0.05, 0.1, dark);
      box(0.29, -0.16 + i * 0.11, 0, 0.13, 0.05, 0.1, dark);
    }
  }
  return group;
}
export class RewardOverlay {
  private nodes = new Map<number, { root: HTMLElement; hp: HTMLElement; previous: string }>();
  constructor(private root: HTMLElement) {}
  private inBounds(item: { x: number; y: number }) {
    return (
      item.x >= 0 &&
      item.x <= this.root.clientWidth &&
      item.y >= 145 &&
      item.y <= this.root.clientHeight - 85
    );
  }
  update(
    items: {
      id: number;
      reward: Reward;
      hp: number;
      max: number;
      unlocked: boolean;
      pickupPrompt?: boolean;
      x: number;
      y: number;
      depth: number;
    }[],
    enabled: boolean,
    level = 1,
  ) {
    const active = new Set<number>(),
      rects: DOMRect[] = [];
    for (const item of items.sort((a, b) => a.depth - b.depth)) {
      if (!enabled || !this.inBounds(item)) continue;
      let entry = this.nodes.get(item.id);
      if (!entry) {
        const root = document.createElement('div'),
          title = document.createElement('strong'),
          details = document.createElement('span'),
          hp = document.createElement('small');
        root.className = 'reward-card';
        root.dataset.category = category(item.reward);
        const presentation = rewardPresentation(item.reward, level);
        title.textContent = presentation.label;
        details.textContent = presentation.detail;
        root.append(title, details, hp);
        this.root.append(root);
        entry = { root, hp, previous: '' };
        this.nodes.set(item.id, entry);
      }
      const node = entry.root,
        value = item.unlocked
          ? item.pickupPrompt
            ? 'WEJDŹ, BY ZEBRAĆ'
            : 'OTWARTA'
          : 'SZKŁO ' + Math.ceil(item.hp) + ' HP';
      node.classList.toggle('pickup-ready', item.unlocked && !!item.pickupPrompt);
      if (entry.previous !== value) {
        entry.hp.textContent = value;
        entry.previous = value;
      }
      node.style.setProperty('--shield-health', `${Math.max(0, item.hp / item.max) * 100}%`);
      node.style.left = Math.max(80, Math.min(this.root.clientWidth - 80, item.x)) + 'px';
      node.style.top = item.y + 'px';
      node.hidden = false;
      const rect = node.getBoundingClientRect();
      if (
        rects.some(
          (r) =>
            r.left < rect.right &&
            r.right > rect.left &&
            r.top < rect.bottom &&
            r.bottom > rect.top,
        )
      ) {
        node.hidden = true;
        continue;
      }
      rects.push(rect);
      active.add(item.id);
    }
    for (const [id, node] of this.nodes)
      if (!active.has(id)) {
        node.root.remove();
        this.nodes.delete(id);
      }
  }
}
