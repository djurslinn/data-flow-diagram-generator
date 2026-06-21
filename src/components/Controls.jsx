import { useState } from 'react';
import { validateConnection } from '../utils/layout';

// SVG Icons
const IconEntity = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
  </svg>
);

const IconProcess = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="10"></circle>
  </svg>
);

const IconDataStore = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <line x1="4" y1="6" x2="20" y2="6"></line>
    <line x1="4" y1="18" x2="20" y2="18"></line>
  </svg>
);

const IconDataFlow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <line x1="5" y1="12" x2="19" y2="12"></line>
    <polyline points="12 5 19 12 12 19"></polyline>
  </svg>
);

const IconChevron = ({ isOpen }) => (
  <svg 
    width="12" 
    height="12" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s', flexShrink: 0 }}
  >
    <polyline points="9 18 15 12 9 6"></polyline>
  </svg>
);

const IconTrash = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    <line x1="10" y1="11" x2="10" y2="17"></line>
    <line x1="14" y1="11" x2="14" y2="17"></line>
  </svg>
);

const Controls = ({ nodes, edges, selectedId, onSelect, onAddNode, onAddEdge, onDeleteNode, onDeleteEdge }) => {
  const [elementType, setElementType] = useState('entity');
  
  // Node state
  const [nodeName, setNodeName] = useState('');
  
  // Edge state
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [edgeLabel, setEdgeLabel] = useState('');
  const [edgeError, setEdgeError] = useState('');

  // Accordion collapsed state
  const [collapsed, setCollapsed] = useState({
    entities: false,
    processes: false,
    datastores: false,
    dataflows: false
  });

  const toggleCollapsed = (cat) => {
    setCollapsed(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  const handleAddElement = (e) => {
    e.preventDefault();
    setEdgeError('');

    if (elementType === 'dataflow') {
      if (!sourceId || !targetId) {
        setEdgeError('Please select both source and target.');
        return;
      }
      if (sourceId === targetId) {
        setEdgeError('Source and target cannot be the same.');
        return;
      }
      const sourceNode = nodes.find(n => n.id === sourceId);
      const targetNode = nodes.find(n => n.id === targetId);
      
      const validationError = validateConnection(sourceNode, targetNode);
      if (validationError) {
        setEdgeError(validationError);
        return;
      }

      onAddEdge({
        source: sourceId,
        target: targetId,
        label: edgeLabel.trim()
      });

      setSourceId('');
      setTargetId('');
      setEdgeLabel('');
    } else {
      if (!nodeName.trim()) return;
      onAddNode({
        type: elementType,
        name: nodeName.trim()
      });
      setNodeName('');
    }
  };

  const entities = nodes.filter(n => n.type === 'entity');
  const processes = nodes.filter(n => n.type === 'process');
  const dataStores = nodes.filter(n => n.type === 'datastore');

  return (
    <div className="controls-panel" onClick={() => onSelect(null)}>
      <div className="controls-header">
        <h1>FlowForge</h1>
        <p>Live DFD Builder (Yourdon & Coad)</p>
      </div>

      <div className="controls-section" onClick={(e) => e.stopPropagation()}>
        <h2>Add Element</h2>
        <form onSubmit={handleAddElement}>
          <div className="form-group">
            <label style={{ display: 'block', marginBottom: '8px' }}>Element Type</label>
            <div className="element-type-selector-grid">
              <button
                type="button"
                className={`type-select-btn ${elementType === 'entity' ? 'active' : ''}`}
                onClick={() => { setElementType('entity'); setEdgeError(''); }}
                title="External Entity"
              >
                <IconEntity />
                <span>Entity</span>
              </button>
              <button
                type="button"
                className={`type-select-btn ${elementType === 'process' ? 'active' : ''}`}
                onClick={() => { setElementType('process'); setEdgeError(''); }}
                title="Process"
              >
                <IconProcess />
                <span>Process</span>
              </button>
              <button
                type="button"
                className={`type-select-btn ${elementType === 'datastore' ? 'active' : ''}`}
                onClick={() => { setElementType('datastore'); setEdgeError(''); }}
                title="Data Store"
              >
                <IconDataStore />
                <span>Data Store</span>
              </button>
              <button
                type="button"
                className={`type-select-btn ${elementType === 'dataflow' ? 'active' : ''}`}
                onClick={() => { setElementType('dataflow'); setEdgeError(''); }}
                title="Data Flow (Connection)"
              >
                <IconDataFlow />
                <span>Data Flow</span>
              </button>
            </div>
          </div>

          {elementType !== 'dataflow' ? (
            <div className="form-group">
              <label htmlFor="node-name-input">Name</label>
              <input 
                id="node-name-input"
                type="text" 
                className="form-control" 
                placeholder={
                  elementType === 'entity' ? 'e.g. Customer' : 
                  elementType === 'process' ? 'e.g. Process Order' : 
                  'e.g. Inventory Database'
                }
                value={nodeName}
                onChange={(e) => setNodeName(e.target.value)}
                required
              />
            </div>
          ) : (
            <>
              <div className="form-group">
                <label htmlFor="source-node-select">Source Node</label>
                <select 
                  id="source-node-select"
                  className="form-control" 
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                  required
                >
                  <option value="">Select Source</option>
                  {nodes.map(n => (
                    <option key={`src-${n.id}`} value={n.id}>
                      {n.type === 'entity' ? '[Entity] ' : n.type === 'process' ? '[Process] ' : '[Data Store] '} 
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="target-node-select">Destination Node</label>
                <select 
                  id="target-node-select"
                  className="form-control" 
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  required
                >
                  <option value="">Select Destination</option>
                  {nodes.map(n => (
                    <option key={`tgt-${n.id}`} value={n.id}>
                      {n.type === 'entity' ? '[Entity] ' : n.type === 'process' ? '[Process] ' : '[Data Store] '} 
                      {n.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="flow-label-input">Flow Label (optional)</label>
                <input 
                  id="flow-label-input"
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Payment Details" 
                  value={edgeLabel}
                  onChange={(e) => setEdgeLabel(e.target.value)}
                />
              </div>
              {edgeError && <div className="error-msg">{edgeError}</div>}
            </>
          )}

          <button type="submit" className="btn btn-primary" style={{ marginTop: '8px', display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center' }}>
            {elementType === 'entity' && <IconEntity />}
            {elementType === 'process' && <IconProcess />}
            {elementType === 'datastore' && <IconDataStore />}
            {elementType === 'dataflow' && <IconDataFlow />}
            Add {elementType === 'dataflow' ? 'Connection' : 'Shape'}
          </button>
        </form>
      </div>

      <div className="controls-section elements-list-section" style={{ borderBottom: 'none', flex: 1, overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <h2>Diagram Elements</h2>
        
        {nodes.length === 0 && edges.length === 0 && (
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>No elements added yet.</p>
        )}

        {/* Entities Accordion */}
        <div className="accordion-group">
          <div className="accordion-header" onClick={() => toggleCollapsed('entities')}>
            <div className="accordion-title-left">
              <IconEntity />
              <span>External Entities ({entities.length})</span>
            </div>
            <IconChevron isOpen={!collapsed.entities} />
          </div>
          {!collapsed.entities && (
            <div className="accordion-content">
              {entities.length === 0 ? (
                <div className="empty-category-msg">No entities.</div>
              ) : (
                entities.map(node => (
                  <div 
                    key={node.id} 
                    className={`element-item ${selectedId === node.id ? 'selected' : ''}`}
                    onClick={() => onSelect(node.id)}
                  >
                    <span className="element-name" title={node.name}>{node.name}</span>
                    <button 
                      className="btn-delete-icon"
                      onClick={(e) => { e.stopPropagation(); onDeleteNode(node.id); }}
                      title="Delete Entity"
                    >
                      <IconTrash />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Processes Accordion */}
        <div className="accordion-group">
          <div className="accordion-header" onClick={() => toggleCollapsed('processes')}>
            <div className="accordion-title-left">
              <IconProcess />
              <span>Processes ({processes.length})</span>
            </div>
            <IconChevron isOpen={!collapsed.processes} />
          </div>
          {!collapsed.processes && (
            <div className="accordion-content">
              {processes.length === 0 ? (
                <div className="empty-category-msg">No processes.</div>
              ) : (
                processes.map(node => (
                  <div 
                    key={node.id} 
                    className={`element-item ${selectedId === node.id ? 'selected' : ''}`}
                    onClick={() => onSelect(node.id)}
                  >
                    <span className="element-name" title={node.name}>{node.name}</span>
                    <button 
                      className="btn-delete-icon"
                      onClick={(e) => { e.stopPropagation(); onDeleteNode(node.id); }}
                      title="Delete Process"
                    >
                      <IconTrash />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Data Stores Accordion */}
        <div className="accordion-group">
          <div className="accordion-header" onClick={() => toggleCollapsed('datastores')}>
            <div className="accordion-title-left">
              <IconDataStore />
              <span>Data Stores ({dataStores.length})</span>
            </div>
            <IconChevron isOpen={!collapsed.datastores} />
          </div>
          {!collapsed.datastores && (
            <div className="accordion-content">
              {dataStores.length === 0 ? (
                <div className="empty-category-msg">No data stores.</div>
              ) : (
                dataStores.map(node => (
                  <div 
                    key={node.id} 
                    className={`element-item ${selectedId === node.id ? 'selected' : ''}`}
                    onClick={() => onSelect(node.id)}
                  >
                    <span className="element-name" title={node.name}>{node.name}</span>
                    <button 
                      className="btn-delete-icon"
                      onClick={(e) => { e.stopPropagation(); onDeleteNode(node.id); }}
                      title="Delete Data Store"
                    >
                      <IconTrash />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Data Flows Accordion */}
        <div className="accordion-group">
          <div className="accordion-header" onClick={() => toggleCollapsed('dataflows')}>
            <div className="accordion-title-left">
              <IconDataFlow />
              <span>Data Flows ({edges.length})</span>
            </div>
            <IconChevron isOpen={!collapsed.dataflows} />
          </div>
          {!collapsed.dataflows && (
            <div className="accordion-content">
              {edges.length === 0 ? (
                <div className="empty-category-msg">No data flows.</div>
              ) : (
                edges.map(edge => {
                  const source = nodes.find(n => n.id === edge.source);
                  const target = nodes.find(n => n.id === edge.target);
                  const labelStr = edge.label ? ` (${edge.label})` : '';
                  const flowText = `${source?.name || '?'} → ${target?.name || '?'}${labelStr}`;
                  return (
                    <div 
                      key={edge.id} 
                      className={`element-item ${selectedId === edge.id ? 'selected' : ''}`}
                      onClick={() => onSelect(edge.id)}
                    >
                      <span className="element-name" title={flowText}>{flowText}</span>
                      <button 
                        className="btn-delete-icon"
                        onClick={(e) => { e.stopPropagation(); onDeleteEdge(edge.id); }}
                        title="Delete Data Flow"
                      >
                        <IconTrash />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Controls;
