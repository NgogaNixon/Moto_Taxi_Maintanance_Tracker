import { Link } from 'react-router-dom'

function Welcome() {
  return (
    <div>
      <header className="top-bar">
        <span className="brand">MotoCare</span>
        <div>
          <Link to="/login" className="btn btn-outline">Login</Link>
          <Link to="/register" className="btn">Register</Link>
        </div>
      </header>

      <section className="hero">
        <h1>Keep every moto on the road</h1>
        <p>
          MotoCare helps moto-taxi owners and mechanics record services,
          repairs and spare parts in one place, so no service is forgotten
          and no repair cost is lost.
        </p>
        <Link to="/register" className="btn btn-big">Get started</Link>
      </section>

      <section className="cards">
        <div className="card">
          <h3>Service reminders</h3>
          <p>See which motos are due for a service before they break down.</p>
        </div>
        <div className="card">
          <h3>Repair history</h3>
          <p>Every repair, part and cost is saved for each motorcycle.</p>
        </div>
        <div className="card">
          <h3>One-tap requests</h3>
          <p>Owners ask for a service in one click and follow its progress.</p>
        </div>
        <div className="card">
          <h3>Clear costs</h3>
          <p>Labour and spare parts are added up for you automatically.</p>
        </div>
      </section>

      <section className="how">
        <h2>How it works</h2>
        <ol>
          <li>Create a free account and add your motorcycle.</li>
          <li>Request a service when you need one.</li>
          <li>A mechanic does the work and records the parts used.</li>
          <li>You see the full history and the total cost.</li>
        </ol>
      </section>

      <footer className="footer">MotoCare, moto-taxi maintenance tracker</footer>
    </div>
  )
}

export default Welcome