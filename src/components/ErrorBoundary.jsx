import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, info: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    this.setState({ info })
    console.error('Component crashed:', error, info)
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          padding: '40px', color: '#f03f45',
          background: '#0a0e13', height: '100%',
          fontFamily: 'monospace', fontSize: '13px',
        }}>
          <div style={{fontSize:'18px',fontWeight:'bold',marginBottom:'16px'}}>
            Component Error
          </div>
          <div style={{color:'#fff',marginBottom:'8px'}}>
            {this.state.error?.message}
          </div>
          <pre style={{color:'#8a8f98',fontSize:'11px',overflow:'auto',whiteSpace:'pre-wrap'}}>
            {this.state.error?.stack}
          </pre>
          <pre style={{color:'#5a6b7d',fontSize:'11px',overflow:'auto',whiteSpace:'pre-wrap',marginTop:'12px'}}>
            {this.state.info?.componentStack}
          </pre>
        </div>
      )
    }
    return this.props.children
  }
}
