import { Link } from 'react-router-dom'

function AccessDenied() {
  return (
    <div>
      <h1 className="page-title">This page is not for your account</h1>
      <p className="page-sub">
        Your account cannot open this page. Use the menu to go to a page you can use.
      </p>
      <Link to="/dashboard" className="btn btn-big">Back to dashboard</Link>
    </div>
  )
}

export default AccessDenied