import { useState } from 'react'
import { Link } from 'react-router-dom'
import ServiceRing from '../components/ServiceRing.jsx'
import BikeShowcase from '../components/BikeShowcase.jsx'
import '../welcome.css'

function Welcome() {
  const [km, setKm] = useState(1200)

  return (
    <div>
      <header className="top-bar">
        <span className="brand">
          <span className="plate">MC</span> MotoCare
        </span>
        <div>
          <Link to="/login" className="btn btn-outline">Login</Link>
          <Link to="/register" className="btn">Register</Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-text">
          <h1>Every moto. Every service. On the record.</h1>
          <p>
            MotoCare keeps the service history, repairs and spare parts of every
            motorcycle in one place. Owners see what is due. Mechanics record what
            they did.
          </p>
          <Link to="/register" className="btn btn-big">Create an account</Link>
        </div>

        <div className="demo">
          <p className="demo-title">Try it: how is this moto doing?</p>
          <ServiceRing kmSince={km} />
          <label htmlFor="km">
            Distance since the last service: <strong>{km.toLocaleString()} km</strong>
          </label>
          <input
            id="km"
            type="range"
            min="0"
            max="4500"
            step="100"
            value={km}
            onChange={(e) => setKm(Number(e.target.value))}
          />
          <p className="demo-note">Example with a service every 3,000 km.</p>
        </div>
      </section>

      <BikeShowcase km={km} setKm={setKm} />

      <section className="ledger">
        <h2>What you can do</h2>
        <ul className="ledger-list">
          <li>
            <span className="plate">Service</span>
            <p>See which motos are due for a service before they break down.</p>
          </li>
          <li>
            <span className="plate">Repairs</span>
            <p>Every repair, part and cost is saved for each motorcycle.</p>
          </li>
          <li>
            <span className="plate">Request</span>
            <p>Owners ask for a service with one button and follow its progress.</p>
          </li>
          <li>
            <span className="plate">Costs</span>
            <p>Labour and spare parts are added up for you.</p>
          </li>
        </ul>
      </section>

      <section className="steps-wrap">
        <h2>How it works</h2>
        <ol className="steps">
          <li>Create an account and add your motorcycle.</li>
          <li>Request a service when you need one.</li>
          <li>A mechanic does the work and records the parts used.</li>
          <li>You see the full history and the total cost.</li>
        </ol>
      </section>

      <footer className="footer">
        MotoCare: made for moto-taxi owners and the mechanics who keep them running.
      </footer>
    </div>
  )
}

export default Welcome