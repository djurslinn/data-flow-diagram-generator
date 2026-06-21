import { useState, useCallback, useEffect, useRef } from 'react';

const Canvas = ({ nodes, edges, selectedId, onSelect, onNodeDrag, onNodeNameChange, onEdgeLabelChange, svgRef }) => {
  const [draggingNode, setDraggingNode] = useState(null);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editingEdgeId, setEditingEdgeId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [editEdgeValue, setEditEdgeValue] = useState('');

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  // ── Fix: native wheel listener with { passive: false } ──────────────────
  useEffect(() => {
    const el = svgRef?.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.001;
      setZoom(prev => Math.min(Math.max(0.2, prev + delta), 2));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [svgRef]);

  const handlePointerDown = (e, id = null) => {
    if (editingNodeId && editingNodeId === id) return;

    if (id) {
      e.stopPropagation();
      setDraggingNode(id);
      onSelect(id);
    } else {
      setIsPanning(true);
      onSelect(null);
    }

    setStartPos({ x: e.clientX, y: e.clientY });
    e.target.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = useCallback((e) => {
    const dx = e.clientX - startPos.x;
    const dy = e.clientY - startPos.y;

    if (draggingNode) {
      if (dx !== 0 || dy !== 0) {
        onNodeDrag(draggingNode, dx / zoom, dy / zoom);
        setStartPos({ x: e.clientX, y: e.clientY });
      }
    } else if (isPanning) {
      if (dx !== 0 || dy !== 0) {
        setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
        setStartPos({ x: e.clientX, y: e.clientY });
      }
    }
  }, [draggingNode, isPanning, startPos, onNodeDrag, zoom]);

  const handlePointerUp = useCallback((e) => {
    if (draggingNode) setDraggingNode(null);
    if (isPanning) setIsPanning(false);
    e.target.releasePointerCapture(e.pointerId);
  }, [draggingNode, isPanning]);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 2));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.2));

  const handleDoubleClick = (e, node) => {
    e.stopPropagation();
    setEditingEdgeId(null);
    setEditingNodeId(node.id);
    setEditValue(node.name);
  };

  const handleEdgeDoubleClick = (e, edge) => {
    e.stopPropagation();
    setEditingNodeId(null);
    setEditingEdgeId(edge.id);
    setEditEdgeValue(edge.label || '');
  };

  const handleEditFinish = () => {
    if (editingNodeId) {
      if (editValue.trim()) onNodeNameChange(editingNodeId, editValue.trim());
      setEditingNodeId(null);
    }
    if (editingEdgeId) {
      onEdgeLabelChange(editingEdgeId, editEdgeValue.trim());
      setEditingEdgeId(null);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      handleEditFinish();
    }
  };

  useEffect(() => {
    const handleClickOutside = () => {
      if (editingNodeId) handleEditFinish();
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  });

  // ── Geometry helpers ─────────────────────────────────────────────────────
  const getRectIntersection = (cx, cy, w, h, angle) => {
    const absCos = Math.abs(Math.cos(angle));
    const absSin = Math.abs(Math.sin(angle));
    let x, y;
    if (w / 2 * absSin <= h / 2 * absCos) {
      x = w / 2 * Math.sign(Math.cos(angle));
      y = x * Math.tan(angle);
    } else {
      y = h / 2 * Math.sign(Math.sin(angle));
      x = y / Math.tan(angle);
    }
    return { x: cx + x, y: cy + y };
  };

  const getPerimeterPoint = (node, angle) => {
    const cx = node.x + node.width / 2;
    const cy = node.y + node.height / 2;
    if (node.type === 'process') {
      const r = node.width / 2;
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    }
    return getRectIntersection(cx, cy, node.width, node.height, angle);
  };

  // ── Text label renderer ──────────────────────────────────────────────────
  const renderTextLabel = (node, textX, textY, textWidth, textHeight, fontSize = '14px') => {
    const isEditing = editingNodeId === node.id;
    return (
      <foreignObject x={textX} y={textY} width={textWidth} height={textHeight} pointerEvents={isEditing ? 'auto' : 'none'}>
        <div
          xmlns="http://www.w3.org/1999/xhtml"
          style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', overflow: 'hidden' }}
          onMouseDown={e => e.stopPropagation()}
        >
          {isEditing ? (
            <textarea
              autoFocus
              value={editValue}
              onChange={(e) => { setEditValue(e.target.value); onNodeNameChange(editingNodeId, e.target.value); }}
              onBlur={handleEditFinish}
              onKeyDown={handleKeyDown}
              style={{
                width: '100%', height: '100%', resize: 'none', border: 'none', outline: 'none',
                textAlign: 'center', fontFamily: 'inherit', fontSize, fontWeight: '600',
                background: 'transparent', color: '#000000', padding: '2px',
                wordWrap: 'break-word', boxSizing: 'border-box', overflow: 'hidden', lineHeight: '1.2'
              }}
            />
          ) : (
            <div style={{ wordWrap: 'break-word', whiteSpace: 'pre-wrap', width: '100%', fontSize, fontWeight: '600', color: '#000000', lineHeight: '1.2' }}>
              {node.name}
            </div>
          )}
        </div>
      </foreignObject>
    );
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <svg
        ref={svgRef}
        className="canvas-svg"
        style={{
          width: '100%', height: '100%', minWidth: '900px', minHeight: '600px',
          cursor: isPanning || draggingNode ? 'grabbing' : 'grab'
        }}
        xmlns="http://www.w3.org/2000/svg"
        onPointerDown={(e) => handlePointerDown(e)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      // ── onWheel intentionally removed — handled via useEffect above ──
      >
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#000000" />
          </marker>
        </defs>

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>

          {/* Edges */}
          {edges.map((edge) => {
            const sourceNode = nodes.find(n => n.id === edge.source);
            const targetNode = nodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            const sCx = sourceNode.x + sourceNode.width / 2;
            const sCy = sourceNode.y + sourceNode.height / 2;
            const tCx = targetNode.x + targetNode.width / 2;
            const tCy = targetNode.y + targetNode.height / 2;

            const angleToTarget = Math.atan2(tCy - sCy, tCx - sCx);
            const angleToSource = Math.atan2(sCy - tCy, sCx - tCx);

            const p1 = getPerimeterPoint(sourceNode, angleToTarget);
            const p2 = getPerimeterPoint(targetNode, angleToSource);

            const distance = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            const curveStrength = Math.min(distance * 0.3, 100);

            const cp1x = p1.x + Math.cos(angleToTarget - 0.2) * curveStrength;
            const cp1y = p1.y + Math.sin(angleToTarget - 0.2) * curveStrength;
            const cp2x = p2.x + Math.cos(angleToSource + 0.2) * curveStrength;
            const cp2y = p2.y + Math.sin(angleToSource + 0.2) * curveStrength;

            const pathData = `M ${p1.x} ${p1.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;

            const midX = 0.125 * p1.x + 0.375 * cp1x + 0.375 * cp2x + 0.125 * p2.x;
            const midY = 0.125 * p1.y + 0.375 * cp1y + 0.375 * cp2y + 0.125 * p2.y;

            const isSelected = selectedId === edge.id;
            const strokeColor = isSelected ? '#3b82f6' : '#000000';
            const strokeWidth = isSelected ? '3' : '2';

            const labelOffset = 0;
            const dxNorm = p2.x - p1.x;
            const dyNorm = p2.y - p1.y;
            const edgeLength = Math.max(Math.hypot(dxNorm, dyNorm), 1);
            const normalX = -dyNorm / edgeLength;
            const normalY = dxNorm / edgeLength;
            const labelX = midX + normalX * labelOffset;
            const labelY = midY + normalY * labelOffset;

            return (
              <g key={edge.id} onClick={(e) => { e.stopPropagation(); onSelect(edge.id); }} style={{ cursor: 'pointer' }}>
                <path d={pathData} fill="none" stroke={strokeColor} strokeWidth={strokeWidth} markerEnd="url(#arrowhead)" />
                {edge.label !== undefined && (
                  <g transform={`translate(${labelX}, ${labelY})`}>
                    {editingEdgeId === edge.id ? (
                      <>
                        <rect x={-60} y={-14} width={120} height={28} fill="#ffffff" rx="3" opacity="0.95" />
                        <foreignObject x={-60} y={-14} width={120} height={28} pointerEvents="auto">
                          <div xmlns="http://www.w3.org/1999/xhtml" style={{ width: '100%', height: '100%' }} onMouseDown={e => e.stopPropagation()}>
                            <textarea
                              autoFocus
                              value={editEdgeValue}
                              onChange={(e) => setEditEdgeValue(e.target.value)}
                              onBlur={handleEditFinish}
                              onKeyDown={handleKeyDown}
                              style={{
                                width: '100%', height: '100%', resize: 'none', border: 'none', outline: 'none',
                                padding: '2px 4px', fontSize: '12px', fontWeight: '600',
                                background: 'transparent', color: '#000000', textAlign: 'center',
                                boxSizing: 'border-box', overflow: 'hidden', lineHeight: '1.4'
                              }}
                            />
                          </div>
                        </foreignObject>
                      </>
                    ) : (
                      <>
                        <rect
                          x={-((edge.label || 'Double-click to edit').length * 7 + 12) / 2}
                          y={-10}
                          width={(edge.label || 'Double-click to edit').length * 7 + 12}
                          height={20}
                          fill="#ffffff"
                          rx="3"
                          opacity="0.9"
                          onDoubleClick={(e) => handleEdgeDoubleClick(e, edge)}
                        />
                        <text
                          x={0} y={0}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="12"
                          fontWeight="600"
                          fill="#000000"
                          style={{ userSelect: 'none' }}
                          onDoubleClick={(e) => handleEdgeDoubleClick(e, edge)}
                        >
                          {edge.label || 'Double-click to edit'}
                        </text>
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            if (!node.width || !node.height) return null;
            const isSelected = selectedId === node.id;
            const strokeColor = isSelected ? '#3b82f6' : '#000000';
            const strokeWidth = isSelected ? '3' : '2';

            if (node.type === 'entity') {
              return (
                <g key={node.id} transform={`translate(${node.x}, ${node.y})`} className="node-group"
                  onPointerDown={(e) => handlePointerDown(e, node.id)}
                  onDoubleClick={(e) => handleDoubleClick(e, node)}>
                  <rect width={node.width} height={node.height} fill="#ffffff" stroke={strokeColor} strokeWidth={strokeWidth} />
                  {renderTextLabel(node, 5, 5, node.width - 10, node.height - 10)}
                </g>
              );
            }

            if (node.type === 'process') {
              const r = node.width / 2;
              const s = node.width / Math.SQRT2;
              const offset = (node.width - s) / 2;
              return (
                <g key={node.id} transform={`translate(${node.x}, ${node.y})`} className="node-group"
                  onPointerDown={(e) => handlePointerDown(e, node.id)}
                  onDoubleClick={(e) => handleDoubleClick(e, node)}>
                  <circle cx={r} cy={r} r={r} fill="#ffffff" stroke={strokeColor} strokeWidth={strokeWidth} />
                  {renderTextLabel(node, offset, offset, s, s, '12px')}
                </g>
              );
            }

            if (node.type === 'datastore') {
              return (
                <g key={node.id} transform={`translate(${node.x}, ${node.y})`} className="node-group"
                  onPointerDown={(e) => handlePointerDown(e, node.id)}
                  onDoubleClick={(e) => handleDoubleClick(e, node)}>
                  <rect width={node.width} height={node.height} fill="transparent" stroke={isSelected ? strokeColor : 'transparent'} strokeWidth={strokeWidth} />
                  <line x1="0" y1="0" x2={node.width} y2="0" stroke={strokeColor} strokeWidth={strokeWidth} pointerEvents="none" />
                  <line x1="0" y1={node.height} x2={node.width} y2={node.height} stroke={strokeColor} strokeWidth={strokeWidth} pointerEvents="none" />
                  {renderTextLabel(node, 10, 5, node.width - 20, node.height - 10)}
                </g>
              );
            }

            return null;
          })}
        </g>
      </svg>

      {/* Zoom controls */}
      <div style={{
        position: 'absolute', bottom: '20px', right: '20px',
        display: 'flex', gap: '8px', backgroundColor: 'var(--bg-panel)',
        padding: '8px', borderRadius: '8px', border: '1px solid var(--border)',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', zIndex: 10
      }}>
        <button className="btn btn-primary btn-sm" onClick={handleZoomOut}>-</button>
        <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.75rem', fontWeight: 'bold', width: '40px', justifyContent: 'center' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button className="btn btn-primary btn-sm" onClick={handleZoomIn}>+</button>
      </div>
    </div>
  );
};

export default Canvas;