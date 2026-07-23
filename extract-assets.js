const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const agPsd = require('ag-psd');
const { readPsd } = agPsd;

function makeFakeCanvas(width, height) {
  const canvas = {
    width, height,
    _data: new Uint8ClampedArray(Math.max(1, width) * Math.max(1, height) * 4),
    getContext(type) {
      return {
        createImageData(w, h) {
          return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
        },
        putImageData(imageData) {
          canvas._data = imageData.data;
          canvas.width = imageData.width;
          canvas.height = imageData.height;
        },
        getImageData(x, y, w, h) {
          return { width: w, height: h, data: canvas._data };
        },
        drawImage() {},
        scale() {},
      };
    },
  };
  return canvas;
}
agPsd.initializeCanvas(makeFakeCanvas);

const SOURCES = [
  { file: 'Halfbody Female by Sutemo.psd', outDir: 'assets/halfbody', key: 'halfbody' },
  { file: 'Female Sprite by Sutemo.psd', outDir: 'assets/fullbody', key: 'fullbody' },
];

function slug(s) {
  return String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function savePng(imageData, left, top, filePath) {
  const { width, height, data } = imageData;
  if (!width || !height) return false;
  const png = new PNG({ width, height });
  png.data.set(data);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, PNG.sync.write(png));
  return true;
}

for (const src of SOURCES) {
  console.log('Processing', src.file);
  const buf = fs.readFileSync(path.join(__dirname, src.file));
  const psd = readPsd(buf, {
    skipCompositeImageData: true,
    skipThumbnail: true,
    useImageData: true,
  });

  const manifest = { canvas: { width: psd.width, height: psd.height }, tree: [] };
  let z = 0;

  function walk(nodes, parentPath) {
    const out = [];
    for (const l of nodes) {
      const name = l.name || 'unnamed';
      const nodePath = parentPath.concat(name);
      if (l.children) {
        out.push({
          name,
          path: nodePath,
          isGroup: true,
          hidden: !!l.hidden,
          children: walk(l.children, nodePath),
        });
      } else if (l.imageData && l.imageData.width && l.imageData.height) {
        const fileName = slug(nodePath.join('__')) + '.png';
        const outPath = path.join(__dirname, src.outDir, fileName);
        savePng(l.imageData, l.left, l.top, outPath);
        out.push({
          name,
          path: nodePath,
          isGroup: false,
          hidden: !!l.hidden,
          z: z++,
          left: l.left,
          top: l.top,
          width: l.imageData.width,
          height: l.imageData.height,
          file: 'assets/' + path.basename(src.outDir) + '/' + fileName,
        });
      } else {
        z++;
      }
    }
    return out;
  }

  manifest.tree = walk(psd.children, []);
  fs.mkdirSync(path.join(__dirname, src.outDir), { recursive: true });
  fs.writeFileSync(path.join(__dirname, src.outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('  canvas', psd.width, 'x', psd.height, '-> wrote manifest to', src.outDir);
}

console.log('Done.');
