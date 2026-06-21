export const NODE_DIMENSIONS = {
  entity: { width: 90, height: 90 }, // Square
  process: { width: 80, height: 80 }, // Circle
  datastore: { width: 140, height: 40 } // Rectangle
};

export const getInitialPosition = (nodes, type) => {
  const colX = {
    entity: 50,
    process: 300,
    datastore: 550
  };

  const sameTypeNodes = nodes.filter(n => n.type === type);
  const count = sameTypeNodes.length;

  return {
    x: colX[type],
    y: 80 + count * 100
  };
};

const breakWord = (word, maxChars) => {
  const chunks = [];
  let i = 0;
  while (i < word.length) {
    chunks.push(word.slice(i, i + maxChars));
    i += maxChars;
  }
  return chunks;
};

export const wrapText = (text, maxWidth, charWidth) => {
  if (!text) return [];
  const lines = text.split('\n');
  const wrappedLines = [];
  const maxChars = Math.max(1, Math.floor(maxWidth / charWidth));
  
  lines.forEach(line => {
    if (line.trim() === '') {
      wrappedLines.push('');
      return;
    }
    const words = line.split(/\s+/);
    let currentLine = '';
    
    words.forEach(word => {
      if (!word) return;
      
      // If the word itself is too long for the entire line width, we break it
      if (word.length * charWidth > maxWidth) {
        if (currentLine) {
          wrappedLines.push(currentLine);
          currentLine = '';
        }
        const chunks = breakWord(word, maxChars);
        for (let i = 0; i < chunks.length - 1; i++) {
          wrappedLines.push(chunks[i]);
        }
        currentLine = chunks[chunks.length - 1];
      } else {
        const testLine = currentLine ? currentLine + ' ' + word : word;
        const testWidth = testLine.length * charWidth;
        
        if (testWidth > maxWidth && currentLine) {
          wrappedLines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
    });
    if (currentLine) {
      wrappedLines.push(currentLine);
    }
  });
  
  return wrappedLines;
};

export const getDynamicDimensions = (type, name) => {
  const base = NODE_DIMENSIONS[type];
  if (!name || name.trim() === '') {
    return { ...base };
  }
  
  const charWidth = 7.5; // Average width of a character in px for 14px font
  const lineHeight = 16.8; // 1.2 * 14px font size
  
  if (type === 'process') {
    const processCharWidth = 6.5; // Process font size is 12px
    const processLineHeight = 14.4; // 1.2 * 12px font size
    const defaultS = base.width / Math.SQRT2; // default inscribed square side
    
    let s = defaultS;
    let wrapped = wrapText(name, s, processCharWidth);
    let wrappedWidth = Math.max(...wrapped.map(l => l.length * processCharWidth), 0);
    let wrappedHeight = wrapped.length * processLineHeight;
    
    // We increment s until both wrappedWidth <= s and wrappedHeight <= s
    while (wrappedWidth > s || wrappedHeight > s) {
      s += 5;
      wrapped = wrapText(name, s, processCharWidth);
      wrappedWidth = Math.max(...wrapped.map(l => l.length * processCharWidth), 0);
      wrappedHeight = wrapped.length * processLineHeight;
    }
    
    const size = Math.max(base.width, s * Math.SQRT2);
    return { width: size, height: size };
  } else if (type === 'entity') {
    // Entity is a square, aspect ratio 1:1.
    // Padding inside the square is 12px total (6px each side)
    const padding = 12;
    const defaultS = base.width - padding; // 78
    
    let s = defaultS;
    let wrapped = wrapText(name, s, charWidth);
    let wrappedWidth = Math.max(...wrapped.map(l => l.length * charWidth), 0);
    let wrappedHeight = wrapped.length * lineHeight;
    
    while (wrappedWidth > s || wrappedHeight > s) {
      s += 5;
      wrapped = wrapText(name, s, charWidth);
      wrappedWidth = Math.max(...wrapped.map(l => l.length * charWidth), 0);
      wrappedHeight = wrapped.length * lineHeight;
    }
    
    const size = Math.max(base.width, s + padding);
    return { width: size, height: size };
  } else if (type === 'datastore') {
    // Data Store: default size 140 x 40. Aspect ratio = 3.5.
    const baseWidth = base.width;
    const baseHeight = base.height;
    const ratio = baseWidth / baseHeight; // 3.5
    
    let w = baseWidth;
    let h = baseHeight;
    
    const getDSAvailable = (currW, currH) => {
      return {
        availW: currW - 20, // 20px padding (10px each side)
        availH: currH - 10  // 10px padding (5px each side)
      };
    };
    
    let { availW, availH } = getDSAvailable(w, h);
    let wrapped = wrapText(name, availW, charWidth);
    let wrappedWidth = Math.max(...wrapped.map(l => l.length * charWidth), 0);
    let wrappedHeight = wrapped.length * lineHeight;
    
    while (wrappedWidth > availW || wrappedHeight > availH) {
      w += 7; // Increment width by 7
      h = w / ratio; // Keep aspect ratio
      ({ availW, availH } = getDSAvailable(w, h));
      wrapped = wrapText(name, availW, charWidth);
      wrappedWidth = Math.max(...wrapped.map(l => l.length * charWidth), 0);
      wrappedHeight = wrapped.length * lineHeight;
    }
    
    return { width: w, height: h };
  }
  
  return base;
};

export const autoAlignNodes = (nodes) => {
  // Advanced column-based alignment that dynamically spaces columns to prevent ANY overlaps
  const columns = {
    entity: [],
    process: [],
    datastore: []
  };

  nodes.forEach(n => {
    if (columns[n.type]) columns[n.type].push(n);
  });

  // Calculate maximum width for each column to determine safe X spacing
  const maxW = {
    entity: Math.max(...columns.entity.map(n => n.width), 150),
    process: Math.max(...columns.process.map(n => n.width), 150),
    datastore: Math.max(...columns.datastore.map(n => n.width), 150)
  };

  // Dynamically assign safe X coordinates with 100px padding between columns
  const paddingX = 100;
  const colX = {
    entity: 50,
    process: 50 + maxW.entity + paddingX,
    datastore: 50 + maxW.entity + paddingX + maxW.process + paddingX
  };

  const newNodes = [...nodes].map(n => ({ ...n }));
  
  Object.keys(columns).forEach(type => {
    let currentY = 80;
    columns[type].forEach(node => {
      const targetNode = newNodes.find(n => n.id === node.id);
      targetNode.x = colX[type];
      targetNode.y = currentY;
      // Add node height + 80px vertical padding
      currentY += (targetNode.height || 100) + 80; 
    });
  });

  return newNodes;
};

export const validateConnection = (sourceNode, targetNode) => {
  if (!sourceNode || !targetNode) return 'Invalid nodes';

  const sType = sourceNode.type;
  const tType = targetNode.type;

  if (sType === 'entity' && tType === 'entity') return 'Entity to Entity connections are not allowed.';
  if (sType === 'entity' && tType === 'datastore') return 'Entity to Data Store connections are not allowed.';
  if (sType === 'datastore' && tType === 'entity') return 'Data Store to Entity connections are not allowed.';
  if (sType === 'datastore' && tType === 'datastore') return 'Data Store to Data Store connections are not allowed.';

  return null; // Valid
};
