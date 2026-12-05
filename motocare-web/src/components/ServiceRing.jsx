import { serviceState } from '../serviceState.js'
import '../ring.css'

const CIRCLE = 2 * Math.PI * 70

function ServiceRing({ kmSince, interval = 3000 }) {
  const info = serviceState(kmSince, interval)
  const dash = info.state === 'late' ? '8 10' : CIRCLE * info.left + ' ' + CIRCLE

  return (
    <div className={`ring ring-${info.state}`}>
      <svg viewBox="0 0 180 180" role="img" aria-label={info.word + ', ' + info.detail}>
        <circle className="ring-track" cx="90" cy="90" r="70" />
        <circle
          className="ring-bar"
          cx="90"
          cy="90"
          r="70"
          strokeDasharray={dash}
          transform="rotate(-90 90 90)"
        />
      </svg>
      <div className="ring-text">
        <strong>{info.word}</strong>
        <span>{info.detail}</span>
      </div>
    </div>
  )
}

export default ServiceRing