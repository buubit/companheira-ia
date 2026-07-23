// Turns the raw manifest.json (full PSD layer tree) into a clean,
// purpose-built options file the frontend can consume directly.
const fs = require('fs');
const path = require('path');

function findGroup(tree, name) {
  return tree.find((n) => n.isGroup && n.name.trim().toLowerCase() === name.toLowerCase());
}
const CANON_COLORS = ['Blonde', 'Brown', 'Silver', 'Pink', 'Black', 'Dark', 'Blondie'];
function canonColor(name) {
  const n = name.trim().toLowerCase();
  const found = CANON_COLORS.find((c) => c.toLowerCase() === n);
  return found || name.trim();
}
function leafByColor(group) {
  const out = {};
  if (!group) return out;
  for (const c of group.children) {
    if (!c.isGroup) out[canonColor(c.name)] = pick(c);
  }
  return out;
}
function pick(n) {
  return { file: n.file, left: n.left, top: n.top, width: n.width, height: n.height, z: n.z };
}
function norm(s) {
  return s.toLowerCase().replace(/[^a-z]/g, '');
}

// ---------- Halfbody (primary, used in quiz + chat) ----------
function buildHalfbody() {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'assets/halfbody/manifest.json'), 'utf8'));
  const tree = manifest.tree;

  const hairBehind = findGroup(tree, 'Hair Behind');
  const hairFront = findGroup(tree, 'Hair Front');
  const costume = findGroup(tree, 'Costume');
  const expr = findGroup(tree, 'Expresssions');
  const blush = findGroup(tree, 'Blush');
  const accessories = findGroup(tree, 'Accessories');
  const baseBody = tree.find((n) => !n.isGroup && n.name.trim().toLowerCase() === 'base body');

  const behindStyles = hairBehind.children.filter((c) => c.isGroup);
  const frontStyles = hairFront.children.filter((c) => c.isGroup);

  // Pair behind/front by trailing digit in the style name (Style 1..Style 5).
  function styleNum(name) {
    const m = name.match(/(\d)/);
    return m ? Number(m[1]) : null;
  }
  const hairStyles = [];
  for (let n = 1; n <= 5; n++) {
    const behind = behindStyles.find((s) => styleNum(s.name) === n);
    const front = frontStyles.find((s) => styleNum(s.name) === n);
    if (!front) continue;
    hairStyles.push({
      id: n,
      label: 'Style ' + n,
      behind: behind ? leafByColor(behind) : null,
      front: leafByColor(front),
    });
  }

  const costumes = costume.children
    .filter((c) => !c.isGroup)
    .map((c) => ({ id: slug(c.name), label: c.name.trim(), ...pick(c) }));

  const expressions = {};
  for (const c of expr.children) {
    if (!c.isGroup) expressions[slug(c.name)] = { label: c.name.trim(), ...pick(c) };
  }

  const blushes = blush.children.filter((c) => !c.isGroup).map((c) => ({ id: slug(c.name), label: c.name.trim(), ...pick(c) }));
  const accessoryList = accessories.children.filter((c) => !c.isGroup).map((c) => ({ id: slug(c.name), label: c.name.trim(), ...pick(c) }));

  return {
    canvas: manifest.canvas,
    baseBody: pick(baseBody),
    hairStyles,
    costumes,
    expressions,
    blushes,
    accessories: accessoryList,
  };
}

function slug(s) {
  return String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// ---------- Fullbody (reveal image) ----------
function buildFullbody() {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'assets/fullbody/manifest.json'), 'utf8'));
  const tree = manifest.tree;

  const hairBehind = findGroup(tree, 'Hair behind');
  const hairFront = findGroup(tree, 'Hair front');
  const costume = findGroup(tree, 'Costume');
  const expr = findGroup(tree, 'Expression');
  const blush = findGroup(tree, 'Blush');
  const baseBody = tree.find((n) => !n.isGroup && n.name.trim().toLowerCase() === 'base body');

  const behindStyles = hairBehind.children.filter((c) => c.isGroup);
  const frontStyles = hairFront.children.filter((c) => c.isGroup);

  function keyOf(name) {
    const n = norm(name);
    if (n.includes('bob')) return 'bob';
    if (n.includes('hime') || n.includes('long')) return 'long';
    if (n.includes('twin')) return 'twin';
    if (n.includes('short')) return 'short';
    return n;
  }
  const hairStyles = [];
  const seen = new Set();
  for (const b of behindStyles) {
    const k = keyOf(b.name);
    const f = frontStyles.find((s) => keyOf(s.name) === k);
    if (!f || seen.has(k)) continue;
    seen.add(k);
    hairStyles.push({ id: k, label: b.name.trim(), behind: leafByColor(b), front: leafByColor(f) });
  }

  const costumes = costume.children.filter((c) => !c.isGroup).map((c) => ({ id: slug(c.name), label: c.name.trim(), ...pick(c) }));
  const expressions = {};
  for (const c of expr.children) if (!c.isGroup) expressions[slug(c.name)] = { label: c.name.trim(), ...pick(c) };
  const blushes = blush.children.filter((c) => !c.isGroup).map((c) => ({ id: slug(c.name), label: c.name.trim(), ...pick(c) }));

  return { canvas: manifest.canvas, baseBody: pick(baseBody), hairStyles, costumes, expressions, blushes };
}

const halfbody = buildHalfbody();
const fullbody = buildFullbody();

fs.writeFileSync(path.join(__dirname, 'assets/halfbody/options.json'), JSON.stringify(halfbody, null, 2));
fs.writeFileSync(path.join(__dirname, 'assets/fullbody/options.json'), JSON.stringify(fullbody, null, 2));

console.log('halfbody hairStyles:', halfbody.hairStyles.map((h) => h.id + ':' + Object.keys(h.front).join(',')));
console.log('halfbody costumes:', halfbody.costumes.map((c) => c.id));
console.log('halfbody expressions:', Object.keys(halfbody.expressions));
console.log('fullbody hairStyles:', fullbody.hairStyles.map((h) => h.id));
console.log('fullbody costumes:', fullbody.costumes.map((c) => c.id));
console.log('Done.');
