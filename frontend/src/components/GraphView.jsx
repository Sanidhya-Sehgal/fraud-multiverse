import { useEffect, useRef } from 'react'
import cytoscape from 'cytoscape'
import fcose from 'cytoscape-fcose'

cytoscape.use(fcose)

const NODE_ICONS = {
  Phone:    '📱',
  UPI:      '💳',
  Telegram: '✈️',
  Device:   '🖥️',
  Unknown:  '⬡',
}

export default function GraphView({ graphData, loading }) {
  const containerRef = useRef(null)
  const cyRef        = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return
    if (cyRef.current) { cyRef.current.destroy(); cyRef.current = null }
    if (!graphData || !graphData.nodes?.length) return

    const elements = [
      ...graphData.nodes.map(n => ({
        data: {
          id:       n.id,
          label:    `${NODE_ICONS[n.type] ?? '⬡'} ${n.label}`,
          type:     n.type,
          color:    n.color,
          isSource: n.isSource,
          fraud:    n.fraud_flag,
        },
      })),
      ...graphData.edges.map((e, i) => ({
        data: {
          id:     `e${i}`,
          source: e.source,
          target: e.target,
          label:  e.type,
        },
      })),
    ]

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color':    'data(color)',
            'label':               'data(label)',
            'color':               '#e8eaf6',
            'font-size':           '11px',
            'font-family':         'JetBrains Mono, monospace',
            'text-valign':         'bottom',
            'text-halign':         'center',
            'text-margin-y':       '6px',
            'text-outline-color':  '#050508',
            'text-outline-width':  '3px',
            'width':               '38px',
            'height':              '38px',
            'border-width':        '2px',
            'border-color':        'data(color)',
            'border-opacity':      '0.8',
          },
        },
        {
          selector: 'node[?isSource]',
          style: {
            'width':         '52px',
            'height':        '52px',
            'border-width':  '3px',
            'border-color':  '#00e5c8',
            'font-weight':   'bold',
          },
        },
        {
          selector: 'node[?fraud]',
          style: {
            'border-width': '2.5px',
            'border-color': '#ff3b5c',
          },
        },
        {
          selector: 'edge',
          style: {
            'width':               '1.5px',
            'line-color':          '#1e2240',
            'target-arrow-color':  '#2a3060',
            'target-arrow-shape': 'vee',
            'curve-style':         'bezier',
            'label':               'data(label)',
            'font-size':           '9px',
            'font-family':         'JetBrains Mono, monospace',
            'color':               '#3d4470',
            'text-outline-color':  '#050508',
            'text-outline-width':  '2px',
            'text-rotation':       'autorotate',
          },
        },
        {
          selector: ':selected',
          style: {
            'border-color':  '#00e5c8',
            'border-width':  '3px',
            'line-color':    '#00e5c8',
          },
        },
      ],
      layout: {
        name:               'fcose',
        animate:            true,
        animationDuration:  800,
        randomize:          true,
        idealEdgeLength:    120,
        nodeRepulsion:      8000,
        numIter:            2500,
        tile:               true,
        tilingPaddingVertical:   10,
        tilingPaddingHorizontal: 10,
      },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      minZoom: 0.3,
      maxZoom: 3,
    })

    cyRef.current = cy
    cy.fit(undefined, 40)
    return () => { if (cyRef.current) cyRef.current.destroy() }
  }, [graphData])

  return (
    <div className="relative w-full h-full">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center z-10 bg-[#050508]/60 backdrop-blur-sm rounded-xl">
          <div className="flex flex-col items-center gap-3">
            <div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
            <span style={{ color: 'var(--accent-cyan)', fontFamily: 'JetBrains Mono', fontSize: 12 }}>
              Traversing graph…
            </span>
          </div>
        </div>
      )}

      {!graphData && !loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
          <div style={{
            width: 80, height: 80,
            borderRadius: '50%',
            border: '2px solid var(--border-bright)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32,
          }}>🕸️</div>
          <p style={{ color: 'var(--text-secondary)', fontFamily: 'DM Sans', fontSize: 14 }}>
            Enter a Phone / UPI ID to visualize
          </p>
          <p style={{ color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 11 }}>
            K-Hop graph will render here
          </p>
        </div>
      )}

      <div ref={containerRef} className="w-full h-full" />

      {/* Legend */}
      {graphData && (
        <div style={{
          position: 'absolute', bottom: 12, left: 12,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 8, padding: '8px 12px',
          display: 'flex', gap: 16,
        }}>
          {[
            { color: '#ff3b5c', label: 'Fraud' },
            { color: '#ffc132', label: 'Suspicious' },
            { color: '#3b82f6', label: 'Safe / Source' },
          ].map(({ color, label }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
              <span style={{ color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono', fontSize: 10 }}>
                {label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
