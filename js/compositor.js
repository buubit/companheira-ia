// Renders a stack of pre-extracted PSD layer PNGs into a responsive,
// absolutely-positioned DOM stack matching the original canvas layout.
const Compositor = (() => {
  function render(container, canvas, layers) {
    container.innerHTML = '';
    container.style.position = 'relative';
    container.style.aspectRatio = `${canvas.width} / ${canvas.height}`;

    const sorted = layers.filter(Boolean).slice().sort((a, b) => a.z - b.z);
    for (const layer of sorted) {
      const img = document.createElement('img');
      img.src = layer.file;
      img.alt = '';
      img.draggable = false;
      img.style.position = 'absolute';
      img.style.left = (layer.left / canvas.width) * 100 + '%';
      img.style.top = (layer.top / canvas.height) * 100 + '%';
      img.style.width = (layer.width / canvas.width) * 100 + '%';
      img.style.height = (layer.height / canvas.height) * 100 + '%';
      img.style.zIndex = String(layer.z);
      img.style.pointerEvents = 'none';
      img.style.userSelect = 'none';
      container.appendChild(img);
    }
  }

  // Builds the ordered layer list for the halfbody portrait from a selection.
  function buildHalfbodyLayers(options, selection) {
    const style = options.hairStyles.find((h) => h.id === selection.hairStyleId) || options.hairStyles[0];
    const behind = style.behind ? style.behind[selection.hairColor] : null;
    const front = style.front[selection.hairColor];
    const costume = options.costumes.find((c) => c.id === selection.costumeId) || options.costumes[0];
    const expression = options.expressions[selection.expressionId] || options.expressions['normal'];
    const blush = options.blushes.find((b) => b.id === selection.blushId) || options.blushes[0];
    const accessories = (selection.accessoryIds || [])
      .map((id) => options.accessories.find((a) => a.id === id))
      .filter(Boolean);

    return [options.baseBody, behind, blush, costume, front, expression, ...accessories];
  }

  // Builds the ordered layer list for the fullbody reveal image.
  function buildFullbodyLayers(options, selection) {
    const style = options.hairStyles.find((h) => h.id === selection.hairStyleId) || options.hairStyles[0];
    const behind = style.behind ? style.behind[selection.hairColor] : null;
    const front = style.front[selection.hairColor] || Object.values(style.front)[0];
    const costume = options.costumes.find((c) => c.id === selection.costumeId) || options.costumes[0];
    const expression = options.expressions[selection.expressionId] || Object.values(options.expressions)[0];
    const blush = options.blushes[0];

    return [options.baseBody, behind, blush, costume, front, expression];
  }

  return { render, buildHalfbodyLayers, buildFullbodyLayers };
})();
