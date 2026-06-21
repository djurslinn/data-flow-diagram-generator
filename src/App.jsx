import { useState, useRef } from 'react';
import Controls from './components/Controls';
import Canvas from './components/Canvas';
import { getInitialPosition, getDynamicDimensions, autoAlignNodes } from './utils/layout';

function App() {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const svgRef = useRef(null);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const handleAddNode = (nodeData) => {
    const pos = getInitialPosition(nodes, nodeData.type);
    const dims = getDynamicDimensions(nodeData.type, nodeData.name);
    const newNode = { ...nodeData, id: generateId(), x: pos.x, y: pos.y, width: dims.width, height: dims.height };
    setNodes(prev => [...prev, newNode]);
  };

  const handleAddEdge = (edgeData) => {
    const newEdge = { ...edgeData, id: generateId() };
    setEdges(prev => [...prev, newEdge]);
  };

  const handleDeleteNode = (id) => {
    setNodes(prev => prev.filter(n => n.id !== id));
    setEdges(prev => prev.filter(e => e.source !== id && e.target !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleDeleteEdge = (id) => {
    setEdges(prev => prev.filter(e => e.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleUpdateNodePosition = (id, dx, dy) => {
    setNodes(prev => prev.map(n =>
      n.id === id ? { ...n, x: n.x + dx, y: n.y + dy } : n
    ));
  };

  const handleUpdateNodeName = (id, newName) => {
    setNodes(prev => prev.map(n => {
      if (n.id === id) {
        const dims = getDynamicDimensions(n.type, newName);
        return { ...n, name: newName, width: dims.width, height: dims.height };
      }
      return n;
    }));
  };

  const handleUpdateEdgeLabel = (id, newLabel) => {
    setEdges(prev => prev.map(e => e.id === id ? { ...e, label: newLabel } : e));
  };

  const handleAutoAlign = () => {
    setNodes(prev => autoAlignNodes(prev));
  };

  const handleExportSVG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'diagram.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPNG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const canvas = document.createElement('canvas');
    const svgSize = svgRef.current.getBoundingClientRect();
    canvas.width = Math.max(svgSize.width, 900);
    canvas.height = Math.max(svgSize.height, 600);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff'; // Light mode background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const img = new Image();
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    img.onload = () => {
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = 'diagram.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    img.src = url;
  };

  const handleExportJSON = () => {
    const data = { nodes, edges };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'project.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (data.nodes && data.edges) {
          // Backwards compatibility for old saves without width/height/x/y
          const sanitizedNodes = data.nodes.map((n, index) => {
            let updatedNode = { ...n };

            // Fix missing coordinates from V1
            if (updatedNode.x === undefined || updatedNode.y === undefined) {
              const pos = getInitialPosition(data.nodes.slice(0, index), updatedNode.type);
              updatedNode.x = pos.x;
              updatedNode.y = pos.y;
            }

            // Fix missing dimensions from V2
            if (!updatedNode.width || !updatedNode.height) {
              const dims = getDynamicDimensions(updatedNode.type, updatedNode.name || 'Unknown');
              updatedNode.width = dims.width;
              updatedNode.height = dims.height;
            }

            return updatedNode;
          });
          setNodes(sanitizedNodes);
          setEdges(data.edges);
        }
      } catch (err) {
        console.error(err);
        alert('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  return (
    <div className="app-container">
      <div className="main-content">
        <Controls
          nodes={nodes}
          edges={edges}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onAddNode={handleAddNode}
          onAddEdge={handleAddEdge}
          onDeleteNode={handleDeleteNode}
          onDeleteEdge={handleDeleteEdge}
        />
        <div className="canvas-panel" onClick={() => setSelectedId(null)}>
          <div className="canvas-toolbar">
            <button className="btn btn-primary btn-sm" onClick={handleAutoAlign}>Auto Align</button>
            <button className="btn btn-primary btn-sm" onClick={handleExportSVG}>Export SVG</button>
            <button className="btn btn-primary btn-sm" onClick={handleExportPNG}>Export PNG</button>
            <button className="btn btn-primary btn-sm" onClick={handleExportJSON}>Save Project</button>
            <label className="btn btn-primary btn-sm" style={{ margin: 0, cursor: 'pointer' }}>
              Load Project
              <input
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={handleImportJSON}
              />
            </label>
          </div>
          <Canvas
            nodes={nodes}
            edges={edges}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onNodeDrag={handleUpdateNodePosition}
            onNodeNameChange={handleUpdateNodeName}
            onEdgeLabelChange={handleUpdateEdgeLabel}
            svgRef={svgRef}
          />
        </div>
      </div>
      <footer className="app-footer">
        <div>
          <span>Full Name: John Doe</span>
          <span style={{ margin: '0 12px' }}>|</span>
          <span>Email: john@example.com</span>
        </div>
        <div>
          <a href="https://digitalheroesco.com" target="_blank" rel="noreferrer" className="footer-link">
            Built for Digital Heroes
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
