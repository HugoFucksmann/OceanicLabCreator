export const splitGradientParts = (str) => {
  const parts = [];
  let current = '';
  let depth = 0;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (char === '(') depth++;
    if (char === ')') depth--;

    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  if (current.trim()) {
    parts.push(current.trim());
  }

  return parts;
};

const parseColorStop = (part, index, total) => {
  // Match rgba(r,g,b,a) o rgb(r,g,b) o hex con posición opcional (case insensitive)
  const rgbaMatch = part.match(/(rgba?\([^)]+\))\s*(\d+(?:\.\d+)?)?%?/i);
  const hexMatch = part.match(/(#[0-9A-Fa-f]{6,8})\s*(\d+(?:\.\d+)?)?%?/i);

  if (rgbaMatch) {
    return {
      color: rgbaMatch[1].toLowerCase(), // Normalizar a lowercase
      position: rgbaMatch[2]
        ? parseFloat(rgbaMatch[2]) / 100
        : index / Math.max(1, total - 1),
    };
  }

  if (hexMatch) {
    return {
      color: hexMatch[1],
      position: hexMatch[2]
        ? parseFloat(hexMatch[2]) / 100
        : index / Math.max(1, total - 1),
    };
  }

  // Fallback: limpiar y normalizar
  const cleanColor = part.trim().replace(/\s+/g, '').toLowerCase();
  if (cleanColor.match(/^(rgb|rgba)\(/)) {
    return {
      color: cleanColor,
      position: index / Math.max(1, total - 1),
    };
  }

  return {
    color: cleanColor || '#FFFFFF',
    position: index / Math.max(1, total - 1),
  };
};

export const parseGradient = (cssGradient) => {
  if (!cssGradient || !cssGradient.includes('gradient')) {
    return {
      type: 'solid',
      stops: [{ color: cssGradient || '#FFFFFF', position: 0 }],
    };
  }

  // Linear gradient
  if (cssGradient.includes('linear-gradient')) {
    const match = cssGradient.match(/linear-gradient\((.+)\)/);
    if (!match)
      return { type: 'solid', stops: [{ color: '#FFFFFF', position: 0 }] };

    const parts = splitGradientParts(match[1]);
    let angle = 180;
    let colorParts = parts;

    if (parts[0] && parts[0].includes('deg')) {
      angle = parseFloat(parts[0]);
      colorParts = parts.slice(1);
    }

    const stops = colorParts.map((part, i) =>
      parseColorStop(part, i, colorParts.length),
    );

    return { type: 'linear', angle, stops };
  }

  // Radial gradient
  if (cssGradient.includes('radial-gradient')) {
    const match = cssGradient.match(/radial-gradient\((.+)\)/);
    if (!match)
      return { type: 'solid', stops: [{ color: '#FFFFFF', position: 0 }] };

    const parts = splitGradientParts(match[1]);
    const colorParts = parts.filter(
      (p) =>
        !p.includes('circle') && !p.includes('ellipse') && !p.includes('at'),
    );

    const stops = colorParts.map((part, i) =>
      parseColorStop(part, i, colorParts.length),
    );

    return { type: 'radial', stops };
  }

  return { type: 'solid', stops: [{ color: '#FFFFFF', position: 0 }] };
};

export const createKonvaGradient = (
  context,
  gradient,
  width,
  height,
) => {
  if (gradient.type === 'solid') {
    return gradient.stops[0].color;
  }

  if (gradient.type === 'linear') {
    const angle = (gradient.angle || 180) * (Math.PI / 180);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Calculate gradient line endpoints
    const x1 = width / 2 - (cos * width) / 2;
    const y1 = height / 2 - (sin * height) / 2;
    const x2 = width / 2 + (cos * width) / 2;
    const y2 = height / 2 + (sin * height) / 2;

    const konvaGradient = context.createLinearGradient(x1, y1, x2, y2);
    gradient.stops.forEach((stop) => {
      konvaGradient.addColorStop(stop.position, stop.color);
    });

    return konvaGradient;
  }

  if (gradient.type === 'radial') {
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.max(width, height) / 2;

    const konvaGradient = context.createRadialGradient(
      centerX,
      centerY,
      0,
      centerX,
      centerY,
      radius,
    );

    gradient.stops.forEach((stop) => {
      konvaGradient.addColorStop(stop.position, stop.color);
    });

    return konvaGradient;
  }

  return '#FFFFFF';
};
