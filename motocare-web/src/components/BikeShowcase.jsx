import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { hotspots } from '../hotspots.js'
import { serviceState } from '../serviceState.js'
import '../showroom.css'

function BikeShowcase({ km, setKm }) {
  const stageRef = useRef(null)
  const [selectedId, setSelectedId] = useState('engine')

  const selectedIndex = hotspots.findIndex((spot) => spot.id === selectedId)
  const selected = hotspots[selectedIndex]
  const selectedInfo = serviceState(km, selected.interval)

  function handleMove(e) {
    if (e.pointerType !== 'mouse') {
      return
    }
    const box = stageRef.current.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width - 0.5
    const y = (e.clientY - box.top) / box.height - 0.5
    stageRef.current.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg')
    stageRef.current.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg')
  }

  function handleLeave() {
    stageRef.current.style.setProperty('--ry', '0deg')
    stageRef.current.style.setProperty('--rx', '0deg')
  }

  return (
    <section className="showroom">
      <h2>Meet the bike we keep running</h2>
      <p className="showroom-intro">
        Tap a numbered dot to see what a mechanic checks on that part. Move the distance
        slider and watch the parts change.
      </p>

      <div className="showroom-grid">
        <div
          className="stage"
          ref={stageRef}
          onPointerMove={handleMove}
          onPointerLeave={handleLeave}
        >
          <div className="tilt">
            <div className="photo">
              <img
                src="/images/moto.webp"
                alt="A blue commuter motorcycle seen from the right side"
                draggable="false"
              />

              {hotspots.map((spot, index) => {
                const info = serviceState(km, spot.interval)
                const isSelected = spot.id === selectedId

                return (
                  <button
                    key={spot.id}
                    type="button"
                    className={`spot spot-${info.state} ${isSelected ? 'is-selected' : ''}`}
                    style={{
                      left: spot.x + '%',
                      top: spot.y + '%',
                      animationDelay: 1 + index * 0.12 + 's',
                    }}
                    onClick={() => setSelectedId(spot.id)}
                    aria-label={spot.name + ': ' + info.word}
                    aria-pressed={isSelected}
                  >
                    <span>{index + 1}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="panel" aria-live="polite">
          <p className="panel-kicker">
            Part {selectedIndex + 1} of {hotspots.length}
          </p>
          <h3>{selected.name}</h3>
          <p className={`status status-${selectedInfo.state}`}>
            {selectedInfo.word}: {selectedInfo.detail}
          </p>
          <p>{selected.text}</p>
          <p className="panel-note">
            Example: serviced every {selected.interval.toLocaleString()} km. Each garage
            sets its own interval.
          </p>

          <label htmlFor="km-showroom">
            Distance since the last service: <strong>{km.toLocaleString()} km</strong>
          </label>
          <input
            id="km-showroom"
            type="range"
            min="0"
            max="4500"
            step="100"
            value={km}
            onChange={(e) => setKm(Number(e.target.value))}
          />

          <ul className="part-list">
            {hotspots.map((spot, index) => {
              const info = serviceState(km, spot.interval)

              return (
                <li key={spot.id}>
                  <button
                    type="button"
                    className={spot.id === selectedId ? 'is-selected' : ''}
                    onClick={() => setSelectedId(spot.id)}
                  >
                    <span className="plate small">{index + 1}</span>
                    {spot.name}
                    <span className={`mini mini-${info.state}`}>{info.word}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <Link to="/register" className="btn">Track my moto</Link>
        </div>
      </div>
    </section>
  )
}

export default BikeShowcase