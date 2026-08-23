import React from 'react'
import { BGMain } from './gammon/components/apps/BGMain'

import './App.css'

function App() {
    return (
        <div className="App">
            <header className="site-header">
                <a className="brand" href="/" aria-label="ProxyGammon home">
                    <span className="brand-mark" aria-hidden="true">PG</span>
                    <span>
                        <strong>ProxyGammon</strong>
                        <small>A Proxydraft side table</small>
                    </span>
                </a>
                <a className="suite-link" href="https://proxydraft.com/">
                    Visit the suite
                </a>
            </header>
            <BGMain />
            <footer className="site-footer">
                <span>Backgammon, minus the velvet rope.</span>
                <a href="https://github.com/silascroe/my-backgammon">Source &amp; credits</a>
            </footer>
        </div>
    )
}

export default App
