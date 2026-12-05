import { useState } from 'react';
import { Beaker } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WaterLabPanel } from './components/WaterLabPanel';

export function App() {
  const [resetCounter, setResetCounter] = useState(0);

  return (
    <ErrorBoundary moduleName="Water Quality Analysis (Wet Lab Bench)" onReset={() => setResetCounter((c) => c + 1)}>
      <div className="app-shell">
        <header className="app-header">
          <div className="header-inner">
            <div className="brand">
              <div className="brand-icon">
                <Beaker size={21} />
              </div>
              <div>
                <h1 className="brand-title">Water Quality Analysis (Wet Lab Bench)</h1>
                <p className="brand-subtitle">Nernst pH calibration, conductivity, EDTA hardness titration & alkalinity speciation</p>
              </div>
            </div>
            <div className="status-pill" title="100% client-side offline-ready workbench">
              <span className="status-dot" />
              24/7 OFFLINE READY
            </div>
          </div>
        </header>

        <main className="main-content">
          <ErrorBoundary
            key={resetCounter}
            moduleName="Water Quality Analysis (Wet Lab Bench)"
            onReset={() => setResetCounter((c) => c + 1)}
          >
            <WaterLabPanel />
          </ErrorBoundary>
        </main>

        <footer className="app-footer">
          Water Quality Analysis (Wet Lab Bench) · Deployed on GitHub Pages · 100% Client-Side Numerical &amp; Analytical Workbench
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
